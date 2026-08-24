#!/usr/bin/env node
/**
 * DIAGNÓSTICO (read-only): que resoluções a Kenlo oferece por foto?
 *
 * Motivo: as fotos ingeridas ficaram em 512x341 e o carrossel da home mostra
 * a 1440px — o navegador amplia 3x e borra. O ingest escolhe a URL com
 * `photo.serving || photo.big || photo.small`, assumindo que `serving` é o
 * original. Este script MEDE cada variante pra confirmar se a suposição está
 * errada.
 *
 * Não grava nada: só lê a Kenlo e baixa algumas fotos pra medir.
 *
 * USO (credenciais por env — as mesmas do ingest):
 *   KENLO_API_KEY=... KENLO_AGENCY_ID=... KENLO_USER_EMAIL=... \
 *     node scripts/diag-kenlo-fotos.mjs
 */

const KENLO = {
  apiKey: process.env.KENLO_API_KEY,
  agencyId: process.env.KENLO_AGENCY_ID,
  email: process.env.KENLO_USER_EMAIL,
  userId: process.env.KENLO_USER_ID || '17579',
  profileId: process.env.KENLO_PROFILE_ID || '1',
  host: 'imob-api.kenlo-open.com',
}

for (const k of ['apiKey', 'agencyId', 'email']) {
  if (!KENLO[k]) {
    console.error('Faltando credencial Kenlo:', k)
    process.exit(1)
  }
}

const userInfo = Buffer.from(
  JSON.stringify({
    email: KENLO.email,
    id_imob: String(KENLO.agencyId),
    id_user: Number(KENLO.userId),
    id_profile: Number(KENLO.profileId),
  }),
).toString('base64')

/** A Kenlo devolve 429 quando o sync (a cada 20min) acabou de rodar. */
async function kenloGet(path, tries = 5) {
  let last
  for (let i = 0; i < tries; i++) {
    const res = await fetch(`https://${KENLO.host}${path}`, {
      headers: { 'X-API-Key': KENLO.apiKey, 'x-user-info': userInfo },
    })
    if (res.ok) return res.json()
    last = res.status
    const espera = 5000 * 2 ** i
    console.error(`  Kenlo ${last} — nova tentativa em ${espera / 1000}s`)
    await new Promise((r) => setTimeout(r, espera))
  }
  throw new Error(`Kenlo ${last} após ${tries} tentativas`)
}

/** Lê largura/altura de JPEG/PNG/WebP sem dependência externa. */
function dimensions(buf) {
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2
    while (i < buf.length) {
      if (buf[i] !== 0xff) { i++; continue }
      const m = buf[i + 1]
      if (m >= 0xc0 && m <= 0xc3) {
        return [buf.readUInt16BE(i + 7), buf.readUInt16BE(i + 5)]
      }
      i += 2 + buf.readUInt16BE(i + 2)
    }
  }
  if (buf.slice(0, 8).toString('binary') === '\x89PNG\r\n\x1a\n') {
    return [buf.readUInt32BE(16), buf.readUInt32BE(20)]
  }
  return [0, 0]
}

async function medir(url) {
  try {
    const r = await fetch(url)
    if (!r.ok) return `HTTP ${r.status}`
    const b = Buffer.from(await r.arrayBuffer())
    const [w, h] = dimensions(b)
    return `${w}x${h}  ${Math.round(b.length / 1024)}KB`
  } catch (e) {
    return `erro: ${String(e.message).slice(0, 30)}`
  }
}

const j = await kenloGet('/v1/listings?scope=agency&per_page=5&page_num=0')
const comFoto = (j.hits || []).filter((h) => (h.photos || []).length > 0)

console.log('Variantes de foto que a Kenlo devolve (2 imóveis, 1ª foto de cada):\n')
for (const h of comFoto.slice(0, 2)) {
  const ref = h.property_reference || h.id
  const p = h.photos[0]
  console.log(`── ${ref} ──`)
  console.log('   campos disponíveis:', Object.keys(p).join(', '))
  for (const campo of ['serving', 'big', 'google', 'big_water_mark', 'small']) {
    if (p[campo]) {
      console.log(`   ${campo.padEnd(9)} → ${await medir(p[campo])}`)
    }
  }
  console.log()
}
