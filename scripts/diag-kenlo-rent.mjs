#!/usr/bin/env node
/**
 * DIAGNÓSTICO (read-only) — por que a locação veio 0 no catálogo Prontos?
 *
 * Puxa os listings da Kenlo (mesma fonte/credenciais do ingest-kenlo-to-r2.mjs)
 * e SÓ ANALISA — não sobe nada pro R2, não grava no Mongo. Responde:
 *   - quantos listings no total
 *   - quantos com is_sale / is_rent verdadeiros
 *   - quantos com rent_price > 0
 *   - se existir aluguel sob OUTRO nome de campo, mostra os candidatos
 *
 * USO (no PC do Pedro, com .env.ingest.local preenchido):
 *   node scripts/diag-kenlo-rent.mjs
 *   node scripts/diag-kenlo-rent.mjs --sample 5   # imprime 5 hits crus (campos de aluguel)
 */

import { readFileSync, existsSync } from 'node:fs';

function loadEnv(files) {
  for (const f of files) {
    if (!existsSync(f)) continue;
    for (const line of readFileSync(f, 'utf8').split('\n')) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
      if (!m) continue;
      const key = m[1];
      const val = m[2].trim().replace(/^["']|["']$/g, '');
      if (process.env[key] === undefined) process.env[key] = val;
    }
  }
}
loadEnv(['.env.ingest.local', '.env.r2.local', '.env.local']);

const args = process.argv.slice(2);
const SAMPLE = (() => {
  const i = args.indexOf('--sample');
  return i >= 0 ? parseInt(args[i + 1], 10) || 3 : 0;
})();

const KENLO = {
  apiKey: process.env.KENLO_API_KEY,
  agencyId: process.env.KENLO_AGENCY_ID,
  email: process.env.KENLO_USER_EMAIL,
  userId: process.env.KENLO_USER_ID || '17579',
  profileId: process.env.KENLO_PROFILE_ID || '1',
  host: 'imob-api.kenlo-open.com',
};

if (!KENLO.apiKey || !KENLO.agencyId || !KENLO.email) {
  console.error('Faltando KENLO_API_KEY / KENLO_AGENCY_ID / KENLO_USER_EMAIL no .env.ingest.local');
  process.exit(1);
}

function userInfo() {
  return Buffer.from(JSON.stringify({
    email: KENLO.email,
    id_imob: String(KENLO.agencyId),
    id_user: Number(KENLO.userId),
    id_profile: Number(KENLO.profileId),
  })).toString('base64');
}

async function kenloGet(path) {
  const res = await fetch(`https://${KENLO.host}${path}`, {
    headers: { 'X-API-Key': KENLO.apiKey, 'x-user-info': userInfo() },
  });
  if (!res.ok) throw new Error(`Kenlo ${res.status} em ${path}: ${(await res.text()).slice(0, 200)}`);
  return res.json();
}

async function fetchAll() {
  const perPage = 100;
  let page = 0, total = null;
  const all = [];
  while (true) {
    const j = await kenloGet(`/v1/listings?scope=agency&per_page=${perPage}&page_num=${page}`);
    total = j.total;
    const hits = j.hits || [];
    if (!hits.length) break;
    all.push(...hits);
    page++;
    if (all.length >= total || page > 50) break;
  }
  return { total, items: all };
}

// Nomes de campo candidatos a "locação" (pra pegar caso não seja is_rent).
const RENT_HINTS = /rent|lease|aluguel|aluga|loca|temporada/i;

async function main() {
  console.log('=== DIAG Kenlo locação (read-only) ===');
  const { total, items } = await fetchAll();
  console.log('total (API):', total, '| baixados:', items.length);

  let saleTrue = 0, rentTrue = 0, rentPricePos = 0, salePricePos = 0;
  const rentFieldCounts = {}; // campo candidato -> quantos hits com valor truthy

  for (const h of items) {
    if (h.is_sale) saleTrue++;
    if (h.is_rent) rentTrue++;
    if (Number(h.rent_price) > 0) rentPricePos++;
    if (Number(h.sale_price) > 0) salePricePos++;
    for (const [k, v] of Object.entries(h)) {
      if (RENT_HINTS.test(k) && v !== null && v !== '' && v !== false && v !== 0) {
        rentFieldCounts[k] = (rentFieldCounts[k] || 0) + 1;
      }
    }
  }

  console.log('');
  console.log('is_sale=true :', saleTrue);
  console.log('is_rent=true :', rentTrue);
  console.log('sale_price>0 :', salePricePos);
  console.log('rent_price>0 :', rentPricePos);
  console.log('');
  console.log('Campos com nome de locação que aparecem com valor (candidatos):');
  const sorted = Object.entries(rentFieldCounts).sort((a, b) => b[1] - a[1]);
  if (!sorted.length) console.log('  (nenhum — a API não devolve locação neste scope)');
  for (const [k, n] of sorted) console.log(`  ${k}: ${n} hits`);

  if (SAMPLE > 0) {
    console.log('');
    console.log(`=== ${SAMPLE} hits crus (só campos de locação/venda) ===`);
    for (const h of items.slice(0, SAMPLE)) {
      const picked = {};
      for (const [k, v] of Object.entries(h)) {
        if (RENT_HINTS.test(k) || /is_sale|sale_price|usage|status/i.test(k)) picked[k] = v;
      }
      console.log(JSON.stringify(picked));
    }
  }
}

main().catch((e) => { console.error('FATAL:', e.message); process.exit(1); });
