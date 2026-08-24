#!/usr/bin/env node
/**
 * Ingestão Kenlo → R2 → Mongo (fonte-da-verdade do site Abyara).
 *
 * Puxa TODOS os imóveis da Abyara da Kenlo Open API (/v1/listings), baixa cada
 * foto, sobe pro Cloudflare R2 (cópia permanente — as URLs originais ingaia/
 * google morrem quando a Abyara sair da Kenlo), e grava um doc canônico rico
 * no Mongo numa collection dedicada.
 *
 * IDEMPOTENTE: key do R2 é determinística (catalogo/{ref}/{i}.jpg) e o doc é
 * upsert por `reference`. Rodar de novo só re-processa o que mudou (ou tudo
 * com --force). Se cair no meio, roda de novo que continua.
 *
 * USO:
 *   1. Preencha .env.ingest.local (veja .env.ingest.local.example)
 *   2. node scripts/ingest-kenlo-to-r2.mjs            # todos
 *      node scripts/ingest-kenlo-to-r2.mjs --limit 10 # teste com 10
 *      node scripts/ingest-kenlo-to-r2.mjs --force    # re-processa tudo
 *      node scripts/ingest-kenlo-to-r2.mjs --dry-run  # sem subir/gravar
 *
 * Credenciais SÓ por env (nunca no código). Ver .env.ingest.local.example.
 */

import { readFileSync, existsSync } from 'node:fs';
import dns from 'node:dns';
import { S3Client, PutObjectCommand, HeadObjectCommand } from '@aws-sdk/client-s3';
import { MongoClient } from 'mongodb';

// ─────────────────────────────────────────────────────────────────────────────
// Mini-loader de .env (sem dep). Carrega, na ordem, os arquivos que existirem.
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
const LIMIT = (() => {
  const i = args.indexOf('--limit');
  if (i < 0) return null;
  const n = parseInt(args[i + 1], 10);
  if (!Number.isFinite(n) || n <= 0) {
    console.error('Uso invalido de --limit. Ex: --limit 10');
    process.exit(1);
  }
  return n;
})();

const KENLO = {
  apiKey: process.env.KENLO_API_KEY,
  agencyId: process.env.KENLO_AGENCY_ID,
  email: process.env.KENLO_USER_EMAIL,
  userId: process.env.KENLO_USER_ID || '17579',
  profileId: process.env.KENLO_PROFILE_ID || '1',
  host: 'imob-api.kenlo-open.com',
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
  collection: process.env.INGEST_COLLECTION || 'catalogo_imoveis',
};
const CONCURRENCY = parseInt(process.env.INGEST_CONCURRENCY || '6', 10);

function requireEnv() {
  const missing = [];
  if (!KENLO.apiKey) missing.push('KENLO_API_KEY');
  if (!KENLO.agencyId) missing.push('KENLO_AGENCY_ID');
  if (!KENLO.email) missing.push('KENLO_USER_EMAIL');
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
    console.error('Preencha .env.ingest.local (ver .env.ingest.local.example)');
    process.exit(1);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Kenlo
// ─────────────────────────────────────────────────────────────────────────────
function kenloUserInfo() {
  return Buffer.from(JSON.stringify({
    email: KENLO.email,
    id_imob: String(KENLO.agencyId),
    id_user: Number(KENLO.userId),
    id_profile: Number(KENLO.profileId),
  })).toString('base64');
}

async function kenloGet(path) {
  // A Kenlo devolve 502/504 intermitente — a mesma página responde na tentativa
  // seguinte. Sem retry, o job diário inteiro morre por um timeout deles.
  let lastErr = null;
  for (let tentativa = 1; tentativa <= 5; tentativa++) {
    try {
      const res = await fetch(`https://${KENLO.host}${path}`, {
        headers: { 'X-API-Key': KENLO.apiKey, 'x-user-info': kenloUserInfo() },
      });
      if (res.ok) return res.json();
      const corpo = (await res.text()).slice(0, 200);
      lastErr = new Error(`Kenlo ${res.status} em ${path}: ${corpo}`);
      if (res.status < 500) throw lastErr; // 4xx não adianta repetir
    } catch (err) {
      lastErr = err;
      if (String(err.message).includes('Kenlo 4')) throw err;
    }
    await new Promise((r) => setTimeout(r, 2000 * tentativa));
  }
  throw lastErr;
}

async function fetchAllListings() {
  const perPage = 100;
  let page = 0;
  let total = null;
  const all = [];
  while (true) {
    const j = await kenloGet(`/v1/listings?scope=agency&per_page=${perPage}&page_num=${page}`);
    total = j.total;
    const hits = j.hits || [];
    if (!hits.length) break;
    all.push(...hits);
    page++;
    if (all.length >= total) break;
    if (page > 50) break; // safety
  }
  return { total, items: all };
}

// ─────────────────────────────────────────────────────────────────────────────
// R2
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

function publicUrl(key) {
  const base = R2.publicBase || 'https://r2-public-base.example';
  return `${base.replace(/\/$/, '')}/${key}`;
}

async function r2Exists(key) {
  try {
    await getS3().send(new HeadObjectCommand({ Bucket: R2.bucket, Key: key }));
    return true;
  } catch {
    return false;
  }
}

async function uploadToR2(key, body, contentType) {
  await getS3().send(new PutObjectCommand({ Bucket: R2.bucket, Key: key, Body: body, ContentType: contentType }));
  return publicUrl(key);
}

async function existingR2Key(prefix) {
  for (const ext of ['jpg', 'jpeg', 'webp', 'png', 'gif']) {
    const key = `${prefix}.${ext}`;
    if (await r2Exists(key)) return key;
  }
  return null;
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────
async function fetchWithRetry(url, tries = 3) {
  let lastErr;
  for (let i = 0; i < tries; i++) {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 30000);
      const res = await fetch(url, { signal: ctrl.signal });
      clearTimeout(t);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res;
    } catch (e) {
      lastErr = e;
      await new Promise((r) => setTimeout(r, 500 * (i + 1)));
    }
  }
  throw lastErr;
}

function extFromContentType(ct) {
  if (!ct) return 'jpg';
  if (ct.includes('png')) return 'png';
  if (ct.includes('webp')) return 'webp';
  if (ct.includes('gif')) return 'gif';
  return 'jpg';
}

// Pool de concorrência limitada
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

// Melhor URL de imagem do listing Kenlo (serving = original; big = 1920)
function bestPhotoUrl(photo) {
  return photo.big || photo.serving || photo.small || null;
}

// Monta o doc canônico a partir do hit do /v1/listings
function toDoc(h, fotos) {
  const ref = h.property_reference || String(h.id);
  // `area` + `area_label` é o que a tela da Kenlo mostra; `area_useful` fica
  // fossilizado quando a área é corrigida depois (431/700 divergiam em 21/08).
  const areaLabel = String(h.area_label || '').toLowerCase();
  const areaUseful = areaLabel.startsWith('út') || areaLabel.startsWith('ut')
    ? (h.area || h.area_useful || 0)
    : (h.area_useful || h.area || 0);
  return {
    reference: ref,
    id_kenlo: h.id,
    abbreviation: h.property_abbreviation_reference || null,
    title: h.property_description ? String(h.property_description).split('\n')[0].slice(0, 200) : null,
    type: h.usage_type || null,
    usage: h.usage || null,
    // A Kenlo NÃO devolve is_sale/is_rent — a finalidade vem do preço.
    transaction: { sale: (h.sale_price || 0) > 0, rent: (h.rent_price || 0) > 0 },
    price: {
      sale: h.sale_price || 0,
      rent: h.rent_price || 0,
      sale_avg_m2: h.sale_average_price || 0,
      condo: h.condo_price || 0,
      iptu: h.municipal_property_tax || 0,
    },
    area: { useful: areaUseful, built: h.area_built || 0 },
    rooms: {
      bedrooms: h.beds || 0,
      suites: h.bedroom_bath || 0,
      bathrooms: h.bathrooms || 0,
      garages: h.total_garages || h.garages || 0,
    },
    address: {
      street: h.location_street_address || null,
      complement: h.location_add_on_address || null,
      neighborhood: h.location_neighborhood || null,
      city: h.location_city || null,
      state: h.location_state || null,
      zipcode: h.location_zipcode || null,
      lat: h.location_latitude || 0,
      lng: h.location_longitude || 0,
    },
    enterprise: h.enterprise ? { id: h.enterprise_id || null, name: h.enterprise } : null,
    broker: (h.brokers && h.brokers[0]) ? { id: h.brokers[0].broker_id, name: h.brokers[0].broker_name } : null,
    description: h.property_description || null,
    characteristics: h.property_characteristics || [],
    status: h.status || null,
    active: true,
    published_on_site: !!h.published_on_site,
    has_proposal: !!h.has_proposal,
    has_negotiation: !!h.has_negotiation,
    fotos, // [{ r2_url, order, source_url, highlight }]
    fotos_count: fotos.length,
    source: 'kenlo',
    kenlo_register_date: h.register_date || null,
    kenlo_updated_date: h.updated_date || null,
    synced_at: new Date(),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Main
// ─────────────────────────────────────────────────────────────────────────────
async function main() {
  requireEnv();
  console.log('=== Ingestão Kenlo → R2 → Mongo ===');
  console.log('Modo:', DRY_RUN ? 'DRY-RUN (não sobe/grava)' : 'REAL', '| force:', FORCE, '| limit:', LIMIT ?? 'todos');
  console.log('R2 bucket:', R2.bucket, '| público:', R2.publicBase);
  console.log('Mongo:', MONGO.db + '.' + MONGO.collection);
  console.log('');

  console.log('1) Puxando catálogo da Kenlo...');
  const { total, items } = await fetchAllListings();
  console.log('   total na Kenlo:', total, '| baixados:', items.length);
  const lista = LIMIT ? items.slice(0, LIMIT) : items;
  console.log('   vou processar:', lista.length);
  console.log('');

  let mongo = null;
  let coll = null;
  if (!DRY_RUN) {
    mongo = new MongoClient(MONGO.uri);
    await mongo.connect();
    coll = mongo.db(MONGO.db).collection(MONGO.collection);
    await coll.createIndex({ reference: 1 }, { unique: true }).catch(() => {});
    await coll.createIndex({ id_kenlo: 1 }).catch(() => {});
    await coll.createIndex({ 'address.neighborhood': 1 }).catch(() => {});
  } else {
    console.log('   [dry-run] Mongo não conectado (só valida fonte Kenlo + monta docs)');
    console.log('');
  }

  const stats = { imoveis: 0, pulados: 0, fotosSubidas: 0, fotosPuladas: 0, fotosFalha: 0, erros: 0 };

  for (const h of lista) {
    const ref = h.property_reference || String(h.id);
    const photos = (h.photos || []).filter((p) => bestPhotoUrl(p));
    try {
      // Resume: se doc existe com mesma qtd de fotos e não é --force, pula as
      // FOTOS — mas os dados (preço, área etc.) sempre atualizam, senão correção
      // feita na Kenlo nunca chega no site.
      if (!FORCE && !DRY_RUN) {
        const existing = await coll.findOne({ reference: ref }, { projection: { fotos_count: 1 } });
        if (existing && existing.fotos_count === photos.length && photos.length > 0) {
          const doc = toDoc(h, []);
          delete doc.fotos;
          delete doc.fotos_count;
          await coll.updateOne(
            { reference: ref },
            { $set: { ...doc, active: true }, $unset: { inactive_since: '' } }
          );
          stats.pulados++;
          const processed = stats.imoveis + stats.pulados + stats.erros;
          if (processed % 25 === 0 || processed === lista.length) {
            console.log(`   [${processed}/${lista.length}] ${ref} — pulado (já ok) | subidas ${stats.fotosSubidas} puladas ${stats.fotosPuladas} falhas ${stats.fotosFalha}`);
          }
          continue;
        }
      }

      // Sobe cada foto (pool de concorrência)
      const fotos = await mapPool(photos, CONCURRENCY, async (p, i) => {
        const src = bestPhotoUrl(p);
        try {
          // key determinística — re-run sobrescreve a mesma
          let key = `catalogo/${ref}/${i}`;
          if (DRY_RUN) {
            return { r2_url: publicUrl(key + '.jpg'), order: i, source_url: src, highlight: !!p.photo_highlight, _dry: true };
          }
          // pula download se já existe no R2 e não é force
          const existingKey = !FORCE ? await existingR2Key(key) : null;
          if (existingKey) {
            stats.fotosPuladas++;
            return { r2_url: publicUrl(existingKey), order: i, source_url: src, highlight: !!p.photo_highlight };
          }
          const res = await fetchWithRetry(src);
          const ct = res.headers.get('content-type') || 'image/jpeg';
          const ext = extFromContentType(ct);
          key = `catalogo/${ref}/${i}.${ext}`;
          const buf = new Uint8Array(await res.arrayBuffer());
          const url = await uploadToR2(key, buf, ct);
          stats.fotosSubidas++;
          return { r2_url: url, order: i, source_url: src, highlight: !!p.photo_highlight };
        } catch (e) {
          stats.fotosFalha++;
          console.log(`   ! foto ${i} de ${ref} falhou: ${e.message}`);
          return null;
        }
      });

      const fotosOk = fotos.filter(Boolean).sort((a, b) => a.order - b.order);
      const doc = toDoc(h, fotosOk);

      if (!DRY_RUN) {
        await coll.updateOne(
          { reference: ref },
          { $set: doc, $unset: { inactive_since: '' }, $setOnInsert: { created_at: new Date() } },
          { upsert: true }
        );
      }
      stats.imoveis++;
      const processed = stats.imoveis + stats.pulados + stats.erros;
      if (processed % 25 === 0 || processed === lista.length) {
        console.log(`   [${processed}/${lista.length}] ${ref} — ${fotosOk.length} fotos | subidas ${stats.fotosSubidas} puladas ${stats.fotosPuladas} falhas ${stats.fotosFalha}`);
      }
    } catch (e) {
      stats.erros++;
      const processed = stats.imoveis + stats.pulados + stats.erros;
      console.log(`   ERRO no imóvel ${ref}: ${e.message}`);
      if (processed % 25 === 0 || processed === lista.length) {
        console.log(`   [${processed}/${lista.length}] progresso | subidas ${stats.fotosSubidas} puladas ${stats.fotosPuladas} falhas ${stats.fotosFalha}`);
      }
    }
  }

  if (!DRY_RUN && !LIMIT) {
    const refs = lista.map((h) => h.property_reference || String(h.id));
    const stale = await coll.updateMany(
      { source: 'kenlo', reference: { $nin: refs } },
      { $set: { active: false, inactive_since: new Date(), synced_at: new Date() } }
    );
    if (stale.modifiedCount > 0) {
      console.log('Imóveis marcados como inativos:', stale.modifiedCount);
    }
  }

  if (mongo) await mongo.close();
  console.log('');
  console.log('=== FIM ===');
  console.log('Imóveis gravados:', stats.imoveis, '| pulados (já ok):', stats.pulados, '| erros:', stats.erros);
  console.log('Fotos subidas:', stats.fotosSubidas, '| puladas (já no R2):', stats.fotosPuladas, '| falhas:', stats.fotosFalha);
}

main().catch((e) => { console.error('FATAL:', e); process.exit(1); });
