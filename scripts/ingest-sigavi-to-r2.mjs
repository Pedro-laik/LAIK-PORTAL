#!/usr/bin/env node
/**
 * Ingestão Sigavi → R2 → Mongo (imóveis de prontos cadastrados DIRETO no Sigavi).
 *
 * Complementa o ingest da Kenlo: o time de prontos às vezes cadastra o imóvel
 * só no Sigavi (caso Referência 2490, 21/08/2026) e ele nunca aparecia no site.
 * Este script lê o feed do site do Sigavi (`/Sigavi/api/Site/Busca` — devolve
 * SÓ o que está habilitado pra divulgação no site, by design), busca ficha
 * técnica + fotos de cada um, baixa as fotos pro R2 e grava o doc canônico na
 * MESMA collection do catálogo (`catalogo_imoveis_prontos`), com
 * `source: 'sigavi'` e `reference` = Id numérico do Sigavi.
 *
 * DEDUPE com a Kenlo: imóvel do feed com `CodigoExterno` preenchido veio da
 * Kenlo (via ponte ou cadastro manual espelhado) e JÁ está no site pelo ingest
 * da Kenlo — é pulado. Só entra o Sigavi-nativo (CodigoExterno vazio).
 *
 * IDEMPOTENTE: key do R2 é determinística (catalogo/{ref}/{i}.jpg) e o doc é
 * upsert por `reference`. Os DADOS atualizam toda rodada; as fotos só quando a
 * contagem muda (ou com --force). Imóvel que some do feed vira active: false.
 *
 * USO:
 *   node scripts/ingest-sigavi-to-r2.mjs            # todos
 *   node scripts/ingest-sigavi-to-r2.mjs --dry-run  # sem subir/gravar
 *   node scripts/ingest-sigavi-to-r2.mjs --force    # re-processa fotos tbm
 *
 * Credenciais SÓ por env: SIGAVI_USER / SIGAVI_PASS (+ as mesmas de R2 e
 * MONGODB_URI do ingest da Kenlo). SIGAVI_BASE_URL é opcional.
 */

import { readFileSync, existsSync } from 'node:fs';
import dns from 'node:dns';
import https from 'node:https';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { MongoClient } from 'mongodb';

// ─────────────────────────────────────────────────────────────────────────────
// Mini-loader de .env (mesmo do ingest da Kenlo)
// ─────────────────────────────────────────────────────────────────────────────
function loadEnv(files) {
  for (const f of files) {
    if (!existsSync(f)) continue;
    const txt = readFileSync(f, 'utf8');
    for (const line of txt.split('\n')) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
      if (!m) continue;
      const key = m[1];
      let val = m[2].trim().replace(/^["']|["']$/g, '');
      if (process.env[key] === undefined) process.env[key] = val;
    }
  }
}
loadEnv(['.env.ingest.local', '.env.r2.local', '.env.local']);

if (process.env.MONGODB_DNS_SERVERS) {
  dns.setServers(process.env.MONGODB_DNS_SERVERS.split(',').map((s) => s.trim()).filter(Boolean));
}

// ─────────────────────────────────────────────────────────────────────────────
// Config
// ─────────────────────────────────────────────────────────────────────────────
const args = process.argv.slice(2);
const FORCE = args.includes('--force');
const DRY_RUN = args.includes('--dry-run');

const SIGAVI = {
  base: process.env.SIGAVI_BASE_URL || 'https://abyara.sigavi360.com.br',
  user: process.env.SIGAVI_USER,
  pass: process.env.SIGAVI_PASS,
};
const R2 = {
  accountId: process.env.R2_ACCOUNT_ID,
  accessKeyId: process.env.R2_ACCESS_KEY_ID,
  secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  bucket: process.env.R2_BUCKET,
  publicBase: process.env.R2_PUBLIC_BASE_URL,
};
const MONGO = {
  uri: process.env.MONGODB_URI || process.env.INGEST_MONGODB_URI,
  db: process.env.INGEST_MONGO_DB || 'ABY-SITE',
  collection: process.env.INGEST_COLLECTION || 'catalogo_imoveis_prontos',
};
const CONCURRENCY = parseInt(process.env.INGEST_CONCURRENCY || '6', 10);
// Piso de sanidade: imóvel sem valor de venda nem locação plausível é cadastro
// de teste (caso Id 1447, casa de R$ 500 da Kelly) — não vai pro site.
const VALOR_MINIMO = parseInt(process.env.SIGAVI_VALOR_MINIMO || '10000', 10);

function requireEnv() {
  const missing = [];
  if (!SIGAVI.user) missing.push('SIGAVI_USER');
  if (!SIGAVI.pass) missing.push('SIGAVI_PASS');
  if (!DRY_RUN) {
    if (!R2.accountId) missing.push('R2_ACCOUNT_ID');
    if (!R2.accessKeyId) missing.push('R2_ACCESS_KEY_ID');
    if (!R2.secretAccessKey) missing.push('R2_SECRET_ACCESS_KEY');
    if (!R2.bucket) missing.push('R2_BUCKET');
    if (!R2.publicBase) missing.push('R2_PUBLIC_BASE_URL');
    if (!MONGO.uri) missing.push('MONGODB_URI');
  }
  if (missing.length) {
    console.error('Faltando env:', missing.join(', '));
    process.exit(1);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Sigavi — ⚠️ o `fetch` (undici) dá 500 no IIS deles; `https` nativo (HTTP/1.1
// + User-Agent de curl) replica o curl e funciona. Mesma técnica do criador de
// disparos (validada com o Pedro em 14/07). Retry pra instabilidade.
// ─────────────────────────────────────────────────────────────────────────────
const UA = 'curl/8.0';
let token = null;

function httpsRaw(url, { method = 'GET', headers = {}, body = null } = {}) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const req = https.request({
      method,
      hostname: u.hostname,
      port: 443,
      path: u.pathname + u.search,
      headers: {
        'User-Agent': UA,
        Accept: '*/*',
        ...headers,
        ...(body != null ? { 'Content-Length': Buffer.byteLength(body) } : {}),
      },
    }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve({
        status: res.statusCode,
        ok: res.statusCode >= 200 && res.statusCode < 300,
        buffer: Buffer.concat(chunks),
        contentType: res.headers['content-type'] || '',
      }));
    });
    req.on('error', reject);
    if (body != null) req.write(body);
    req.end();
  });
}

async function sigaviJson(path, { method = 'GET', headers = {}, body = null } = {}, tentativas = 4) {
  let lastErr = null;
  for (let t = 1; t <= tentativas; t++) {
    try {
      const res = await httpsRaw(`${SIGAVI.base}${path}`, {
        method,
        headers: { ...(token ? { Authorization: `bearer ${token}` } : {}), ...headers },
        body,
      });
      if (res.ok) return JSON.parse(res.buffer.toString('utf8') || 'null');
      lastErr = new Error(`Sigavi ${res.status} em ${path}: ${res.buffer.toString('utf8').slice(0, 200)}`);
      if (res.status < 500 && res.status !== 429) throw lastErr;
    } catch (err) {
      lastErr = err;
      if (String(err.message).match(/Sigavi 4\d\d/)) throw err;
    }
    await new Promise((r) => setTimeout(r, 1500 * t));
  }
  throw lastErr;
}

async function autenticar() {
  const body = new URLSearchParams({
    username: SIGAVI.user,
    password: SIGAVI.pass,
    grant_type: 'password',
  });
  const j = await sigaviJson('/Sigavi/api/Acesso/Token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });
  if (!j.access_token) throw new Error('Sigavi: token não veio na resposta de auth');
  token = j.access_token;
}

const listarFeed = () =>
  sigaviJson('/Sigavi/api/Site/Busca', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{}',
  });
const fichaTecnica = (id) => sigaviJson(`/Sigavi/api/Site/GetFichaTecnica/${id}`);
const listarFotos = (id) => sigaviJson(`/Sigavi/api/Site/GetFotos/${id}`);

// ─────────────────────────────────────────────────────────────────────────────
// R2 (mesma convenção do ingest da Kenlo: catalogo/{ref}/{i}.jpg)
// ─────────────────────────────────────────────────────────────────────────────
let s3 = null;
function getS3() {
  if (!s3) {
    s3 = new S3Client({
      region: 'auto',
      endpoint: `https://${R2.accountId}.r2.cloudflarestorage.com`,
      credentials: { accessKeyId: R2.accessKeyId, secretAccessKey: R2.secretAccessKey },
    });
  }
  return s3;
}

async function subirFoto(ref, i, url) {
  const res = await httpsRaw(url);
  if (!res.ok) throw new Error(`foto ${res.status}: ${url}`);
  const buf = res.buffer;
  const key = `catalogo/${ref}/${i}.jpg`;
  await getS3().send(new PutObjectCommand({
    Bucket: R2.bucket,
    Key: key,
    Body: buf,
    ContentType: res.contentType || 'image/jpeg',
  }));
  return `${R2.publicBase}/${key}`;
}

async function mapPool(items, limit, fn) {
  const results = new Array(items.length);
  let idx = 0;
  async function worker() {
    while (idx < items.length) {
      const i = idx++;
      results[i] = await fn(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

// ─────────────────────────────────────────────────────────────────────────────
// Dedupe por endereço: cadastro manual no Sigavi não preenche CodigoExterno,
// então o mesmo imóvel pode existir na Kenlo com outra referência (casos reais:
// Sigavi 1448 = Kenlo AD0027; Sigavi 1009 = Kenlo AP1093). Regra: mesma rua +
// mesmo número E (mesma área útil OU mesmo preço de venda) = duplicata.
// ─────────────────────────────────────────────────────────────────────────────
const normRua = (s) => String(s || '')
  .toLowerCase()
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/\b(av|avenida|r|rua|al|alameda|travessa|pca|praca|estrada|marginal|do|da|de|dos|das|rio)\b/g, '')
  .replace(/[^a-z0-9]/g, '');

function chaveEndereco(street) {
  const m = String(street || '').match(/n?[ºo°]?\s*(\d{1,6})\s*$|,\s*(\d{1,6})/);
  const numero = m ? (m[1] || m[2]) : (String(street || '').match(/(\d{2,6})/) || [])[1] || '';
  return normRua(String(street || '').replace(/,?\s*n?[ºo°]?\s*\d+.*$/, '')) + '#' + numero;
}

function acharDuplicataKenlo(doc, docsKenlo) {
  const chave = chaveEndereco(doc.address.street);
  if (!chave || chave.endsWith('#')) return null;
  for (const k of docsKenlo) {
    if (k.chave !== chave) continue;
    const areaBate = doc.area.useful > 0 && Math.abs((k.area || 0) - doc.area.useful) <= 1;
    const precoBate = doc.price.sale > 0 && k.sale === doc.price.sale;
    if (areaBate || precoBate) return k.reference;
  }
  return null;
}

// ─────────────────────────────────────────────────────────────────────────────
// Doc canônico (mesmo shape do ingest da Kenlo; source: 'sigavi')
// ─────────────────────────────────────────────────────────────────────────────
const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0; // Sigavi usa sentinelas negativas (ex: ValorLocacao -100)
};

function toDoc(item, ficha, fotos) {
  const ref = String(item.Id);
  const venda = num(ficha.ValorVenda);
  const locacao = num(ficha.ValorLocacao);
  const areaUtil = num(ficha.AreaUtil);
  const rua = [ficha.Logradouro, ficha.Numero ? `nº ${ficha.Numero}` : null].filter(Boolean).join(', ');
  return {
    reference: ref,
    id_sigavi: item.Id,
    abbreviation: null,
    title: (ficha.Titulo || '').trim() || null, // vazio → o site compõe o título
    type: ficha.Tipo || item.Tipo || null,
    usage: ficha.Finalidade || null,
    transaction: { sale: venda > 0, rent: locacao > 0 },
    price: {
      sale: venda,
      rent: locacao,
      sale_avg_m2: venda > 0 && areaUtil > 0 ? Math.round((venda / areaUtil) * 100) / 100 : 0,
      condo: num(ficha.ValorCondominio),
      iptu: num(ficha.ValorImposto),
    },
    area: { useful: areaUtil, built: num(ficha.AreaConstruida) || num(ficha.AreaTotal) },
    rooms: {
      bedrooms: num(ficha.Dormitorio),
      suites: num(ficha.Suite),
      bathrooms: num(ficha.WC),
      garages: num(ficha.Vaga),
    },
    address: {
      street: rua || null,
      complement: (ficha.Complemento || '').trim() || null,
      neighborhood: ficha.BairroComercial || ficha.Bairro || null,
      city: ficha.Cidade || null,
      state: ficha.UF || null,
      zipcode: ficha.Cep || null,
      lat: Number(ficha.Latitude) || 0,
      lng: Number(ficha.Longitude) || 0,
    },
    enterprise: ficha.Empreendimento ? { id: null, name: ficha.Empreendimento } : null,
    broker: ficha.Promotor
      ? { id: ficha.IdPromotor || null, name: ficha.Promotor }
      : null,
    description: (ficha.Descricao || '').trim() || null,
    // Nomes já vêm em português ("Área de Serviço") — o labelCaracteristica do
    // site deixa rótulo pronto passar incólume.
    characteristics: (ficha.Caracteristicas || []).map((c) => c.Nome).filter(Boolean),
    status: ficha.Situacao || item.Disponibilidade || null,
    active: true,
    published_on_site: item.PublicadoSite !== false,
    has_proposal: false,
    has_negotiation: false,
    fotos,
    fotos_count: fotos.length,
    source: 'sigavi',
    sigavi_updated_date: ficha.DataAtualizacao || null,
    synced_at: new Date(),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Main
// ─────────────────────────────────────────────────────────────────────────────
async function main() {
  requireEnv();
  console.log('=== Ingestão Sigavi → R2 → Mongo ===');
  console.log('Modo:', DRY_RUN ? 'DRY-RUN (não sobe/grava)' : 'REAL', '| force:', FORCE);
  console.log('Mongo:', MONGO.db + '.' + MONGO.collection, '| piso de valor:', VALOR_MINIMO);
  console.log('');

  console.log('1) Autenticando e puxando o feed do site do Sigavi...');
  await autenticar();
  const feed = await listarFeed();
  console.log('   no feed (habilitados pro site):', feed.length);

  // Sigavi-nativos = sem CodigoExterno (com código, veio da Kenlo e já está no site)
  const nativos = feed.filter((i) => !(i.CodigoExterno || '').trim());
  console.log('   Sigavi-nativos (sem CodigoExterno):', nativos.length,
    '→', nativos.map((i) => i.Id).join(', ') || '(nenhum)');
  console.log('');

  let mongo = null;
  let coll = null;
  let docsKenlo = [];
  if (MONGO.uri) {
    mongo = new MongoClient(MONGO.uri);
    await mongo.connect();
    coll = mongo.db(MONGO.db).collection(MONGO.collection);
    docsKenlo = (await coll
      .find({ source: { $ne: 'sigavi' }, active: { $ne: false } },
        { projection: { reference: 1, 'address.street': 1, 'area.useful': 1, 'price.sale': 1 } })
      .toArray())
      .map((d) => ({
        reference: d.reference,
        chave: chaveEndereco(d.address?.street),
        area: d.area?.useful || 0,
        sale: d.price?.sale || 0,
      }));
    console.log('   docs de outras fontes pro dedupe por endereço:', docsKenlo.length);
  } else if (DRY_RUN) {
    console.log('   [dry-run] sem MONGODB_URI — dedupe por endereço desligado');
  }

  const stats = { gravados: 0, pulados: 0, teste: 0, duplicatas: 0, erros: 0, fotosSubidas: 0, inativados: 0 };
  const refsVistas = new Set();

  for (const item of nativos) {
    const ref = String(item.Id);
    try {
      const ficha = await fichaTecnica(item.Id);

      // Cadastro de teste / lixo: sem valor plausível de venda nem locação
      if (num(ficha.ValorVenda) < VALOR_MINIMO && num(ficha.ValorLocacao) <= 0) {
        console.log(`   ${ref} — IGNORADO (valores baixos demais: venda ${ficha.ValorVenda}, locação ${ficha.ValorLocacao} — cadastro de teste?)`);
        stats.teste++;
        continue;
      }
      const docPrevio = toDoc(item, ficha, []);
      const dup = acharDuplicataKenlo(docPrevio, docsKenlo);
      if (dup) {
        console.log(`   ${ref} — IGNORADO (duplicata de ${dup} da Kenlo: mesmo endereço + área/preço)`);
        stats.duplicatas++;
        continue;
      }
      refsVistas.add(ref);

      const fotosSigavi = ((await listarFotos(item.Id)) || [])
        .filter((f) => f.Url)
        .sort((a, b) => (a.Ordem || 0) - (b.Ordem || 0));

      if (DRY_RUN) {
        const doc = toDoc(item, ficha, []);
        console.log(`   [dry] ${ref} — ${doc.type} ${doc.address.neighborhood} | R$ ${doc.price.sale} | ${fotosSigavi.length} fotos | ${doc.rooms.bedrooms}q ${doc.area.useful}m²`);
        stats.gravados++;
        continue;
      }

      // Fotos: pula quando a contagem não mudou (dados atualizam sempre)
      const existing = await coll.findOne({ reference: ref }, { projection: { fotos_count: 1, fotos: 1 } });
      let fotos;
      if (!FORCE && existing && existing.fotos_count === fotosSigavi.length && fotosSigavi.length > 0) {
        fotos = existing.fotos;
        stats.pulados++;
      } else {
        fotos = (await mapPool(fotosSigavi, CONCURRENCY, async (f, i) => {
          try {
            const r2_url = await subirFoto(ref, i, f.Url);
            stats.fotosSubidas++;
            return { r2_url, order: i, source_url: f.Url, highlight: i === 0 };
          } catch (err) {
            console.log(`      foto ${i} falhou: ${err.message.slice(0, 120)}`);
            return null;
          }
        })).filter(Boolean);
      }

      const doc = toDoc(item, ficha, fotos);
      await coll.updateOne(
        { reference: ref },
        { $set: doc, $unset: { inactive_since: '' } },
        { upsert: true }
      );
      stats.gravados++;
      console.log(`   ${ref} — ok (${doc.type} ${doc.address.neighborhood} | R$ ${doc.price.sale} | ${fotos.length} fotos)`);
    } catch (err) {
      stats.erros++;
      console.log(`   ${ref} — ERRO: ${err.message.slice(0, 200)}`);
    }
  }

  // Inativa imóvel Sigavi que sumiu do feed (desabilitado pro site / vendido)
  if (!DRY_RUN) {
    const r = await coll.updateMany(
      { source: 'sigavi', active: { $ne: false }, reference: { $nin: [...refsVistas] } },
      { $set: { active: false, inactive_since: new Date() } }
    );
    stats.inativados = r.modifiedCount;
  }
  if (mongo) await mongo.close();

  console.log('');
  console.log('=== FIM ===');
  console.log(`Gravados: ${stats.gravados} | fotos puladas (já ok): ${stats.pulados} | teste ignorado: ${stats.teste} | duplicatas: ${stats.duplicatas} | erros: ${stats.erros}`);
  console.log(`Fotos subidas: ${stats.fotosSubidas} | inativados: ${stats.inativados}`);
  if (stats.erros > 0) process.exitCode = 1;
}

main().catch((err) => {
  console.error('FATAL:', err);
  process.exit(1);
});
