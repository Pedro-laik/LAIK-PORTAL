#!/usr/bin/env node
/**
 * DIAGNÓSTICO: as fotos da Kenlo são servidas pelo lh3.googleusercontent.com.
 * Essas URLs aceitam sufixo de tamanho (=s0 original, =w1920, =s2048...).
 * Este script mede o que cada sufixo devolve — se funcionar, dá pra buscar a
 * foto em alta SEM depender da variante `big` da Kenlo e SEM limite de taxa
 * (é o CDN de imagem, não a API).
 *
 * USO: KENLO_* por env
 *   node scripts/diag-google-sizes.mjs
 */

const K = {
  apiKey: process.env.KENLO_API_KEY,
  agencyId: process.env.KENLO_AGENCY_ID,
  email: process.env.KENLO_USER_EMAIL,
  host: 'imob-api.kenlo-open.com',
}
const ui = Buffer.from(JSON.stringify({
  email: K.email, id_imob: String(K.agencyId),
  id_user: Number(process.env.KENLO_USER_ID || '17579'),
  id_profile: Number(process.env.KENLO_PROFILE_ID || '1'),
})).toString('base64')

function dims(b) {
  if (b[0] === 0xff && b[1] === 0xd8) {
    let i = 2
    while (i < b.length) {
      if (b[i] !== 0xff) { i++; continue }
      const m = b[i + 1]
      if (m >= 0xc0 && m <= 0xc3) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]
      i += 2 + b.readUInt16BE(i + 2)
    }
  }
  return [0, 0]
}

async function medir(url) {
  try {
    const r = await fetch(url)
    if (!r.ok) return `HTTP ${r.status}`
    const b = Buffer.from(await r.arrayBuffer())
    const [w, h] = dims(b)
    return `${w}x${h}  ${Math.round(b.length / 1024)}KB`
  } catch (e) { return `erro ${String(e.message).slice(0, 24)}` }
}

let res, tent = 0
while (tent < 8) {
  res = await fetch(`https://${K.host}/v1/listings?scope=agency&per_page=3&page_num=0`, {
    headers: { 'X-API-Key': K.apiKey, 'x-user-info': ui },
  })
  if (res.ok) break
  const e = Math.min(15000 * 2 ** tent, 240000)
  console.log(`[${res.status}] aguardando ${e / 1000}s…`)
  await new Promise((r) => setTimeout(r, e))
  tent++
}
if (!res.ok) { console.error('Kenlo indisponível'); process.exit(1) }

const j = await res.json()
const foto = (j.hits || []).flatMap((h) => h.photos || []).find((p) => p.big || p.serving)
if (!foto) { console.error('nenhuma foto'); process.exit(1) }

const base = (foto.big || foto.serving).split('=')[0] // tira sufixo existente
console.log('URL base (sem sufixo):')
console.log(' ', base.slice(0, 95) + '…\n')
console.log('Sufixo          resultado')
console.log('-'.repeat(42))
for (const suf of ['', '=s0', '=s2048', '=w1920', '=w2560', '=s4096']) {
  console.log(`${(suf || '(nenhum)').padEnd(15)} ${await medir(base + suf)}`)
}
console.log('\nVariantes que a Kenlo entrega, pra comparar:')
for (const c of ['serving', 'big']) {
  if (foto[c]) console.log(`${c.padEnd(15)} ${await medir(foto[c])}`)
}
