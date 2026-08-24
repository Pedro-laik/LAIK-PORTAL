#!/usr/bin/env node
/**
 * Rebaixa as fotos da Kenlo em ALTA e sobrescreve as mesmas chaves no R2.
 *
 * POR QUE EXISTE: a ingestão original escolhia a variante `serving`, que é uma
 * MINIATURA FIXA de 512x341 — medido em 07/08/2026. O carrossel da home mostra a
 * 1440px, então o navegador ampliava 3x e borrava ("todas as imagens em destaque
 * estão sem qualidade", Abyara). A variante `big` é a real (medimos 1620x1080).
 *
 * COMO NÃO PRECISA MEXER NO MONGO: a key do R2 é determinística
 * (`catalogo/{ref}/{i}.jpg`) e o doc guarda essa URL. Sobrescrevendo a MESMA key
 * com a imagem maior, o site passa a servir a nova sem nenhuma alteração no banco.
 *
 * ESCOPO CONTROLADO: recebe as referências por argumento. Sem argumento, NÃO faz
 * nada (evita disparar 34 mil downloads por engano).
 *
 * USO:
 *   node scripts/reingest-fotos-hd.mjs AP0300 AP1094        # imóveis específicos
 *   node scripts/reingest-fotos-hd.mjs --dry-run AP0300     # só mede, não grava
 *   node scripts/reingest-fotos-hd.mjs --todos              # TUDO (demorado)
 *
 * Credenciais por env: KENLO_* e R2_*.
 */

import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3'

const args = process.argv.slice(2)
const DRY = args.includes('--dry-run')
const TODOS = args.includes('--todos')
const REFS = new Set(args.filter((a) => !a.startsWith('--')))

if (!TODOS && REFS.size === 0) {
  console.error('Informe as referências (ex.: AP0300 AP1094) ou --todos.')
  process.exit(1)
}

const KENLO = {
  apiKey: process.env.KENLO_API_KEY,
  agencyId: process.env.KENLO_AGENCY_ID,
  email: process.env.KENLO_USER_EMAIL,
  userId: process.env.KENLO_USER_ID || '17579',
  profileId: process.env.KENLO_PROFILE_ID || '1',
  host: 'imob-api.kenlo-open.com',
}
for (const k of ['apiKey', 'agencyId', 'email']) {
  if (!KENLO[k]) { console.error('Faltando credencial Kenlo:', k); process.exit(1) }
}
for (const k of ['R2_ACCOUNT_ID', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'R2_BUCKET']) {
  if (!DRY && !process.env[k]) { console.error('Faltando env:', k); process.exit(1) }
}

const userInfo = Buffer.from(JSON.stringify({
  email: KENLO.email,
  id_imob: String(KENLO.agencyId),
  id_user: Number(KENLO.userId),
  id_profile: Number(KENLO.profileId),
})).toString('base64')

const s3 = DRY ? null : new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  },
})

/** A Kenlo limita agressivamente (429 com retryAfter ~10s, mas às vezes trava
 *  por minutos). Espera longa e paciente — este script não tem pressa. */
async function kenloGet(path, tries = 8) {
  let last
  for (let i = 0; i < tries; i++) {
    const res = await fetch(`https://${KENLO.host}${path}`, {
      headers: { 'X-API-Key': KENLO.apiKey, 'x-user-info': userInfo },
    })
    if (res.ok) return res.json()
    last = res.status
    if (res.status !== 429) throw new Error(`Kenlo ${res.status} em ${path}`)
    const espera = Math.min(15000 * 2 ** i, 240000)
    console.log(`   [429] aguardando ${Math.round(espera / 1000)}s…`)
    await new Promise((r) => setTimeout(r, espera))
  }
  throw new Error(`Kenlo ${last} — desisti após ${tries} tentativas`)
}

function dims(buf) {
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2
    while (i < buf.length) {
      if (buf[i] !== 0xff) { i++; continue }
      const m = buf[i + 1]
      if (m >= 0xc0 && m <= 0xc3) return [buf.readUInt16BE(i + 7), buf.readUInt16BE(i + 5)]
      i += 2 + buf.readUInt16BE(i + 2)
    }
  }
  if (buf.slice(0, 8).toString('binary') === '\x89PNG\r\n\x1a\n')
    return [buf.readUInt32BE(16), buf.readUInt32BE(20)]
  return [0, 0]
}

function ext(ct) {
  if (!ct) return 'jpg'
  if (ct.includes('png')) return 'png'
  if (ct.includes('webp')) return 'webp'
  if (ct.includes('gif')) return 'gif'
  return 'jpg'
}

async function todasAsFichas() {
  const perPage = 100
  let page = 0
  const all = []
  while (true) {
    const j = await kenloGet(`/v1/listings?scope=agency&per_page=${perPage}&page_num=${page}`)
    const hits = j.hits || []
    if (!hits.length) break
    all.push(...hits)
    page++
    if (all.length >= j.total || page > 50) break
  }
  return all
}

const hits = await todasAsFichas()
const alvo = TODOS ? hits : hits.filter((h) => REFS.has(h.property_reference || String(h.id)))
console.log(`\nFichas na Kenlo: ${hits.length} | vou processar: ${alvo.length}\n`)

if (alvo.length === 0) {
  console.log('Nenhuma ficha casou com as referências informadas.')
  process.exit(0)
}

let trocadas = 0, iguais = 0, falhas = 0
for (const h of alvo) {
  const ref = h.property_reference || String(h.id)
  const fotos = h.photos || []
  console.log(`── ${ref} (${fotos.length} fotos)`)

  for (let i = 0; i < fotos.length; i++) {
    const p = fotos[i]
    const urlBig = p.big || p.serving || p.small
    if (!urlBig) { falhas++; continue }
    try {
      const r = await fetch(urlBig)
      if (!r.ok) { console.log(`   ${i}: HTTP ${r.status}`); falhas++; continue }
      const buf = Buffer.from(await r.arrayBuffer())
      const [w, hh] = dims(buf)
      const key = `catalogo/${ref}/${i}.${ext(r.headers.get('content-type'))}`

      if (i === 0) {
        // Uma vez por imóvel: mostra a URL, pra descobrir se o tamanho está no
        // caminho (se estiver, dá pra derivar a versão grande sem chamar a API).
        console.log(`   padrão da URL: ${urlBig.slice(0, 110)}`)
      }
      if (DRY) {
        console.log(`   ${i}: ${w}x${hh} (${Math.round(buf.length / 1024)}KB) → ${key} [dry-run]`)
        continue
      }
      await s3.send(new PutObjectCommand({
        Bucket: process.env.R2_BUCKET,
        Key: key,
        Body: buf,
        ContentType: r.headers.get('content-type') || 'image/jpeg',
      }))
      if (w > 600) trocadas++
      else iguais++
      if (i < 3 || i === fotos.length - 1) {
        console.log(`   ${i}: ${w}x${hh} (${Math.round(buf.length / 1024)}KB) gravada`)
      }
    } catch (e) {
      console.log(`   ${i}: erro ${String(e.message).slice(0, 50)}`)
      falhas++
    }
  }
}

console.log(`\n=== FIM ===`)
console.log(`fotos em alta gravadas: ${trocadas} | ainda pequenas: ${iguais} | falhas: ${falhas}`)
if (!DRY) console.log('As keys do R2 foram sobrescritas — o site serve a nova sem mexer no Mongo.')
