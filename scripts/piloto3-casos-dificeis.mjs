/**
 * PILOTO 3 — os dois piores casos da base (05/08/2026)
 *
 * Pintassilgo 336 (62 plantas) e MAC Ibirapuera (33 plantas, nomes com variantes
 * de final/duplex/opção). Aqui NÃO existe gabarito no nome do arquivo, então o que
 * se mede é diferente do piloto 2:
 *   1. ela ABSTÉM quando é ambíguo, ou chuta com confiança alta? (o que mais importa)
 *   2. plantas que são a mesma unidade recebem a mesma tipologia?
 *   3. os dormitórios contados batem com a tipologia atribuída?
 * A conferência visual de uma amostra é feita fora deste script.
 *
 * Tipologias vêm da API real do SDR_LAIK (mesma fonte que o site usa).
 */
import { MongoClient } from 'mongodb'
import fs from 'node:fs'

const MODEL = 'gemini-3.1-pro-preview'
const ALVOS = ['Pintassilgo', 'MAC Ibirapuera']
const MAX_PLANTAS = 40 // teto por empreendimento, pra caber numa chamada

const cofre = fs.readFileSync(`${process.env.HOME}/.jarvis/chaves/gaby.env`, 'utf8')
const GEMINI_KEY = cofre.match(/^GEMINI_API_KEY=(.+)$/m)?.[1].trim()
const envLocal = fs.readFileSync('.env.local', 'utf8')
const pick = (k) =>
  envLocal.match(new RegExp(`^${k}=(.+)$`, 'm'))?.[1].trim().replace(/^["']|["']$/g, '')
const uri = pick('MONGODB_URI')
const SDR_URL = pick('SDR_SEARCH_URL')
const SDR_KEY = pick('SDR_SEARCH_API_KEY')

/** Tipologias reais do empreendimento, via a mesma API que o site consome. */
async function tipologiasDe(nome) {
  const r = await fetch(`${SDR_URL}/site/properties/by-name`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', Authorization: `Bearer ${SDR_KEY}` },
    body: JSON.stringify({ name: nome }),
  })
  if (!r.ok) throw new Error(`SDR ${r.status}: ${(await r.text()).slice(0, 200)}`)
  const j = await r.json()
  // resposta: { exact, typologies: [...] } — as linhas da planilha do empreendimento
  const linhas = j.typologies ?? (j.exact ? [j.exact] : [])
  // agrupa as linhas da planilha em tipologias únicas (area + dorms)
  const mapa = new Map()
  for (const p of linhas) {
    const area = Number(String(p.metragem ?? '').replace(',', '.')) || 0
    const dorms = Number(p.quartos ?? 0) || 0
    if (!area && !dorms) continue
    const chave = `${area}|${dorms}`
    if (!mapa.has(chave))
      mapa.set(chave, {
        area,
        dorms,
        vagas: Number(String(p.vagas ?? '').replace(',', '.')) || 0,
        disposicao: p.disposicao ?? '',
      })
  }
  return [...mapa.values()]
    .sort((a, b) => a.area - b.area)
    .map((t, i) => ({ id: `T${i + 1}`, ...t }))
}

const BAD = /(logo|banner|whats|campanha|teaser|email|mkt|slide|obsolet)/
const ehPlanta = (h) => !h.includes('�') && /planta/.test(h) && !/implanta/.test(h) && !BAD.test(h)

const client = new MongoClient(uri)
await client.connect()
const docs = await client.db('ABY-SITE').collection('imoveis').find({}).toArray()
await client.close()

for (const alvo of ALVOS) {
  console.log(`\n${'='.repeat(70)}\n${alvo}\n${'='.repeat(70)}`)

  let tipologias
  try {
    const doc0 = docs.find((d) => (d.projeto || '').toLowerCase().includes(alvo.toLowerCase()))
    tipologias = await tipologiasDe(doc0?.projeto ?? alvo)
  } catch (e) {
    console.log(`!! nao consegui as tipologias reais: ${e.message}`)
    continue
  }
  if (!tipologias.length) {
    console.log('!! a API nao devolveu tipologia nenhuma — pular')
    continue
  }
  console.log(`tipologias reais (${tipologias.length}):`)
  for (const t of tipologias) console.log(`   ${t.id}: ${t.area} m² · ${t.dorms} dorm · ${t.vagas} vaga(s) · ${t.disposicao}`)

  const doc = docs.find((d) => (d.projeto || '').toLowerCase().includes(alvo.toLowerCase()))
  const urls = []
  for (const p of doc.pastas ?? [])
    for (const u of p.imagens ?? [])
      if (ehPlanta(`${p.pasta} ${u}`.toLowerCase())) urls.push(u)
  urls.sort()

  const plantas = []
  for (const url of urls.slice(0, MAX_PLANTAS)) {
    const r = await fetch(url)
    if (!r.ok) continue
    const buf = Buffer.from(await r.arrayBuffer())
    plantas.push({
      arquivo: decodeURIComponent(url.split('/').pop()),
      url,
      mime: r.headers.get('content-type') || 'image/jpeg',
      b64: buf.toString('base64'),
    })
  }
  console.log(`\nplantas baixadas: ${plantas.length} (de ${urls.length} no acervo)\n`)

  const partes = []
  plantas.forEach((p, i) => {
    partes.push({ text: `--- Planta ${i + 1} ---` })
    partes.push({ inline_data: { mime_type: p.mime, data: p.b64 } })
  })
  partes.push({
    text: `Acima estão ${plantas.length} imagens de UM MESMO empreendimento, numeradas de 1 a ${plantas.length}.
NEM TODAS são planta de unidade: pode haver implantação do terreno, planta de pavimento inteiro,
área comum (piscina, academia, salão) e material de marketing. Essas NÃO devem ser atribuídas.

Tipologias cadastradas neste empreendimento:
${tipologias.map((t) => `- ${t.id}: ${t.area} m² · ${t.dorms} dormitório(s) · ${t.vagas} vaga(s)${t.disposicao ? ` · ${t.disposicao}` : ""}`).join('\n')}

Tarefa: para cada imagem, atribuir a tipologia mais provável — ou recusar.

Como raciocinar:
- A metragem NÃO está escrita nas plantas. Não tente lê-la. Compare TAMANHO RELATIVO entre as
  plantas do conjunto: a maior corresponde à tipologia de maior área, e assim por diante.
- Conte os dormitórios — isso elimina boa parte das opções.
- Se a imagem não for planta de UMA unidade, use "tipologia_id": null e diga o que ela é em "tipo".
- Se duas tipologias forem indistinguíveis para aquela planta (mesma área e mesmos dormitórios,
  ou diferença pequena demais para ver na imagem), use "tipologia_id": null e confiança "baixa".
  RECUSAR é a resposta certa nesse caso — não chute.
- Plantas que sejam claramente a MESMA unidade em versões diferentes devem receber a MESMA tipologia.

Responda SÓ com JSON:
{
  "atribuicoes": [
    { "planta": 1, "tipo": "unidade"|"implantacao"|"pavimento"|"area_comum"|"outro",
      "tipologia_id": "T3" | null, "dormitorios_contados": number|null,
      "confianca": "alta"|"media"|"baixa", "porque": "1 frase curta" }
  ]
}`,
  })

  const r = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${GEMINI_KEY}`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: partes }],
        generationConfig: {
          temperature: 0,
          responseMimeType: 'application/json',
          maxOutputTokens: 65536,
        },
      }),
    },
  )
  if (!r.ok) {
    console.log(`!! gemini ${r.status}: ${(await r.text()).slice(0, 300)}`)
    continue
  }
  const j = await r.json()
  const txt = j.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') ?? ''
  let out
  try {
    out = JSON.parse(txt)
  } catch {
    console.log('!! JSON invalido:', txt.slice(0, 300))
    continue
  }

  const tp = (id) => tipologias.find((t) => t.id === id)
  let atribuidas = 0,
    recusadas = 0,
    naoUnidade = 0,
    incoerentes = 0
  for (const a of out.atribuicoes) {
    const p = plantas[a.planta - 1]
    if (!p) continue
    if (a.tipo !== 'unidade') naoUnidade++
    else if (a.tipologia_id == null) recusadas++
    else atribuidas++
    // coerência: dormitórios contados batem com a tipologia atribuída?
    const t = tp(a.tipologia_id)
    const coerente = !t || a.dormitorios_contados == null || t.dorms === a.dormitorios_contados
    if (!coerente) incoerentes++
    const marca = a.tipo !== 'unidade' ? '--' : a.tipologia_id ? (coerente ? 'ok' : '!!') : '??'
    console.log(
      `  ${marca} p${String(a.planta).padStart(2)} ${String(a.tipo).padEnd(12)} ` +
        `${String(a.tipologia_id ?? '-').padEnd(4)} ${t ? `${t.area}m2/${t.dorms}d` : ''}`.padEnd(46) +
        `IA leu ${String(a.dormitorios_contados ?? '-')}d [${a.confianca}] ${p.arquivo.slice(0, 40)}`,
    )
  }
  console.log(`\n  --- ${alvo} ---`)
  console.log(`  atribuídas ................ ${atribuidas}`)
  console.log(`  RECUSOU (ambíguo) ......... ${recusadas}   <- queremos que isso exista`)
  console.log(`  descartadas (não é unidade) ${naoUnidade}`)
  console.log(`  INCOERENTES (dorm != tipologia) ... ${incoerentes}   <- queremos ZERO`)
  console.log(`  tokens: ${j.usageMetadata?.promptTokenCount} in / ${j.usageMetadata?.candidatesTokenCount} out`)

  fs.writeFileSync(
    `/tmp/piloto3-${alvo.replace(/\W+/g, '-').toLowerCase()}.json`,
    JSON.stringify({ tipologias, out, plantas: plantas.map((p) => ({ arquivo: p.arquivo, url: p.url })) }, null, 2),
  )
}
