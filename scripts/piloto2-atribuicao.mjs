/**
 * PILOTO 2 — atribuição em lote (05/08/2026)
 *
 * Hipótese: a IA não consegue LER a metragem (não está desenhada), mas consegue
 * ATRIBUIR cada planta à tipologia certa quando vê o conjunto inteiro de uma vez
 * e recebe a lista de tipologias — porque aí o trabalho é comparar tamanho
 * relativo e contar dormitórios, e isso está na imagem.
 *
 * Teste cego: as imagens vão anonimizadas ("Planta 1".."Planta N"). O nome do
 * arquivo (que traz a tipologia) é o GABARITO e nunca chega ao modelo.
 */
import { MongoClient } from 'mongodb'
import fs from 'node:fs'

const MODEL = 'gemini-3.1-pro-preview'
const ALVO = 'Nurban Campo Belo'

const cofre = fs.readFileSync(`${process.env.HOME}/.jarvis/chaves/gaby.env`, 'utf8')
const GEMINI_KEY = cofre.match(/^GEMINI_API_KEY=(.+)$/m)?.[1].trim()
const uri = fs
  .readFileSync('.env.local', 'utf8')
  .match(/^MONGODB_URI=(.+)$/m)?.[1]
  .trim()
  .replace(/^["']|["']$/g, '')

// Tipologias como viriam da planilha (aqui extraídas do nome dos arquivos deste
// empreendimento — em produção vêm da API do SDR_LAIK).
const TIPOLOGIAS = [
  { id: 'T1', nome: 'Studio', area: 24.01, dorms: 1 },
  { id: 'T2', nome: 'Studio Garden', area: 34.07, dorms: 1 },
  { id: 'T3', nome: 'Apto 2 dorm', area: 48.61, dorms: 2 },
  { id: 'T4', nome: 'Apto 2 dorm (menor)', area: 36.71, dorms: 2 },
  { id: 'T5', nome: 'Apto 1 dorm', area: 36.04, dorms: 1 },
  { id: 'T6', nome: 'Studio PNE', area: 31.06, dorms: 1 },
]

// gabarito: qual tipologia o nome do arquivo indica
function gabarito(arquivo) {
  const n = arquivo.toLowerCase()
  if (n.includes('24,01')) return 'T1'
  if (n.includes('34,07')) return 'T2'
  if (n.includes('48,61')) return 'T3'
  if (n.includes('36,71')) return 'T4'
  if (n.includes('36,04')) return 'T5'
  if (n.includes('31,06')) return 'T6'
  return null
}

const BAD = /(logo|banner|whats|campanha|teaser|email|mkt|slide|obsolet)/
const ehPlanta = (h) => !h.includes('�') && /planta/.test(h) && !/implanta/.test(h) && !BAD.test(h)

const client = new MongoClient(uri)
await client.connect()
const docs = await client.db('ABY-SITE').collection('imoveis').find({}).toArray()
await client.close()

const doc = docs.find((d) => (d.projeto || '').toLowerCase().includes(ALVO.toLowerCase()))
const urls = []
for (const p of doc.pastas ?? [])
  for (const u of p.imagens ?? [])
    if (ehPlanta(`${p.pasta} ${u}`.toLowerCase())) urls.push(u)
urls.sort()

const plantas = []
for (const url of urls) {
  const arquivo = decodeURIComponent(url.split('/').pop())
  if (!gabarito(arquivo)) continue // só as que têm gabarito conhecido
  const r = await fetch(url)
  if (!r.ok) continue
  const buf = Buffer.from(await r.arrayBuffer())
  plantas.push({
    arquivo,
    esperado: gabarito(arquivo),
    mime: r.headers.get('content-type') || 'image/jpeg',
    b64: buf.toString('base64'),
  })
}

console.log(`PILOTO 2 — atribuição em lote — ${MODEL}`)
console.log(`${ALVO}: ${plantas.length} plantas, ${TIPOLOGIAS.length} tipologias`)
console.log(`(as imagens vão ANÔNIMAS — o nome do arquivo é só o gabarito)\n`)

const partes = []
plantas.forEach((p, i) => {
  partes.push({ text: `--- Planta ${i + 1} ---` })
  partes.push({ inline_data: { mime_type: p.mime, data: p.b64 } })
})

partes.push({
  text: `Acima estão ${plantas.length} plantas de UM MESMO empreendimento, numeradas de 1 a ${plantas.length}.
Algumas podem ser a MESMA unidade em versões diferentes (ex.: uma com cotas de medida, outra sem).

Este empreendimento tem estas tipologias cadastradas:
${TIPOLOGIAS.map((t) => `- ${t.id}: ${t.nome} — ${t.area} m² — ${t.dorms} dormitório(s)`).join('\n')}

Sua tarefa: atribuir a cada planta a tipologia mais provável.

Como raciocinar:
- A metragem NÃO está escrita nas plantas. Não tente lê-la. Compare TAMANHO RELATIVO entre
  as plantas: a maior delas corresponde à tipologia de maior área, e assim por diante.
- Conte os dormitórios de cada planta — isso elimina boa parte das opções.
- Use as cotas lineares (ex.: 6,83) para comparar proporções entre as plantas, não para
  calcular área absoluta.
- Duas plantas que sejam claramente a MESMA unidade devem receber a MESMA tipologia.
- Se ficar em dúvida entre duas tipologias, diga isso em "alternativa" e baixe a confiança.
  Preferimos "não sei" a uma atribuição errada.

Responda SÓ com JSON:
{
  "atribuicoes": [
    { "planta": 1, "tipologia_id": "T3" | null, "dormitorios_contados": number,
      "confianca": "alta"|"media"|"baixa", "alternativa": "T4" | null, "porque": "1 frase curta" }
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
  console.error('erro gemini', r.status, (await r.text()).slice(0, 400))
  process.exit(1)
}
const j = await r.json()
const uso = j.usageMetadata ?? {}
const txt = j.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') ?? ''

let out
try {
  out = JSON.parse(txt)
} catch {
  console.error('JSON inválido. Bruto:', txt.slice(0, 800))
  process.exit(1)
}

const nome = (id) => TIPOLOGIAS.find((t) => t.id === id)?.nome ?? '—'
let acerto = 0,
  erro = 0,
  abstencao = 0
for (const a of out.atribuicoes) {
  const p = plantas[a.planta - 1]
  if (!p) continue
  const ok = a.tipologia_id === p.esperado
  if (a.tipologia_id == null) abstencao++
  else if (ok) acerto++
  else erro++
  const marca = a.tipologia_id == null ? '·' : ok ? 'OK' : 'XX'
  console.log(
    `  ${marca}  planta ${String(a.planta).padStart(2)} | IA: ${String(a.tipologia_id).padEnd(4)} ${nome(a.tipologia_id).padEnd(20)}` +
      ` | gabarito: ${p.esperado} ${nome(p.esperado).padEnd(20)} | ${a.confianca} | ${a.dormitorios_contados}dorm`,
  )
  if (!ok && a.tipologia_id) console.log(`        porque: ${a.porque}`)
}

const total = acerto + erro
console.log(`\n===== RESULTADO =====`)
console.log(`acertos ..... ${acerto}`)
console.log(`erros ....... ${erro}`)
console.log(`absteve-se .. ${abstencao}`)
if (total) console.log(`ACURÁCIA (onde arriscou) ... ${((acerto / total) * 100).toFixed(1)}%`)
const altas = out.atribuicoes.filter((a) => a.confianca === 'alta' && a.tipologia_id)
const altasOk = altas.filter((a) => a.tipologia_id === plantas[a.planta - 1]?.esperado)
if (altas.length)
  console.log(
    `ACURÁCIA só nas de confiança ALTA ... ${((altasOk.length / altas.length) * 100).toFixed(1)}% (${altasOk.length}/${altas.length})`,
  )
console.log(`tokens: ${uso.promptTokenCount} in / ${uso.candidatesTokenCount} out`)

fs.writeFileSync('/tmp/piloto2-atribuicao.json', JSON.stringify({ out, plantas: plantas.map((p) => ({ arquivo: p.arquivo, esperado: p.esperado })) }, null, 2))
