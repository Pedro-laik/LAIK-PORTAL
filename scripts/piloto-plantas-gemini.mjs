/**
 * PILOTO — a IA consegue ler a planta? (05/08/2026)
 *
 * Pega N plantas de 3 empreendimentos no ABY-SITE, manda cada imagem pro Gemini
 * e pede um JSON estruturado. NÃO decide tipologia — só LÊ o que está desenhado.
 * O casamento planta<->tipologia é código, depois, com o resultado disto.
 *
 * Uso: node tmp-piloto-plantas.mjs   (apagar depois — arquivo temporário)
 */
import { MongoClient } from 'mongodb'
import fs from 'node:fs'

const MODEL = 'gemini-3.1-pro-preview'
const ALVOS = ['Nurban Campo Belo', 'MAC Ibirapuera', 'Genesis Residencial']
const POR_EMPREENDIMENTO = 14
const PARALELO = 6

const cofre = fs.readFileSync(`${process.env.HOME}/.jarvis/chaves/gaby.env`, 'utf8')
const GEMINI_KEY = cofre.match(/^GEMINI_API_KEY=(.+)$/m)?.[1].trim()
const uri = fs
  .readFileSync('.env.local', 'utf8')
  .match(/^MONGODB_URI=(.+)$/m)?.[1]
  .trim()
  .replace(/^["']|["']$/g, '')
if (!GEMINI_KEY || !uri) throw new Error('faltou GEMINI_API_KEY ou MONGODB_URI')

const BAD = /(logo|banner|whats|campanha|teaser|email|mkt|slide|obsolet)/
const ehPlanta = (hay) =>
  !hay.includes('�') && /planta/.test(hay) && !/implanta/.test(hay) && !BAD.test(hay)

const PROMPT = `Você está vendo a imagem de uma PLANTA de um empreendimento imobiliário brasileiro.

Leia APENAS o que está escrito/desenhado na imagem. Não invente e não deduza nada que não esteja visível.

Responda SÓ com JSON válido, sem markdown, neste formato:
{
  "tipo": "unidade" | "implantacao" | "pavimento" | "area_comum" | "outro",
  "area_privativa_m2": number | null,
  "area_total_m2": number | null,
  "dormitorios": number | null,
  "suites": number | null,
  "vagas": number | null,
  "rotulo": string | null,
  "textos_de_area_lidos": string[],
  "confianca": "alta" | "media" | "baixa",
  "motivo_confianca": string
}

Regras:
- "tipo": "unidade" = planta de UM apartamento. "implantacao" = o terreno/torres vistos de cima.
  "pavimento" = andar inteiro com várias unidades. "area_comum" = piscina, academia, salão.
- "area_privativa_m2": a metragem PRIVATIVA da unidade. Se a planta mostrar só uma área e não
  disser se é privativa ou total, coloque em "area_total_m2" e deixe privativa null.
- "textos_de_area_lidos": copie LITERALMENTE cada texto de metragem que você conseguir ler
  (ex.: "59,32 m² privativos"). É o que permite auditar sua leitura.
- "rotulo": o nome/código da tipologia se estiver escrito (ex.: "TIPO 1", "FINAL 3", "Studio").
- "confianca": "baixa" se a imagem estiver ilegível, cortada, ou se você não tiver certeza do número.
  Preferimos "não sei" a um número errado.`

async function lerPlanta(url) {
  const t0 = Date.now()
  const resp = await fetch(url)
  if (!resp.ok) return { erro: `download ${resp.status}` }
  const buf = Buffer.from(await resp.arrayBuffer())
  const mime = resp.headers.get('content-type') || 'image/jpeg'

  const r = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${GEMINI_KEY}`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { inline_data: { mime_type: mime, data: buf.toString('base64') } },
              { text: PROMPT },
            ],
          },
        ],
        generationConfig: { temperature: 0, responseMimeType: 'application/json' },
      }),
    },
  )
  if (!r.ok) return { erro: `gemini ${r.status}: ${(await r.text()).slice(0, 200)}` }
  const j = await r.json()
  const txt = j.candidates?.[0]?.content?.parts?.[0]?.text ?? ''
  const uso = j.usageMetadata ?? {}
  try {
    return {
      leitura: JSON.parse(txt),
      kb: Math.round(buf.length / 1024),
      ms: Date.now() - t0,
      tokens_in: uso.promptTokenCount,
      tokens_out: uso.candidatesTokenCount,
    }
  } catch {
    return { erro: 'json invalido', bruto: txt.slice(0, 300) }
  }
}

const client = new MongoClient(uri)
await client.connect()
const docs = await client.db('ABY-SITE').collection('imoveis').find({}).toArray()
await client.close()

const fila = []
for (const alvo of ALVOS) {
  const doc = docs.find((d) => (d.projeto || '').toLowerCase().includes(alvo.toLowerCase()))
  if (!doc) {
    console.error(`!! nao achei: ${alvo}`)
    continue
  }
  const urls = []
  for (const p of doc.pastas ?? [])
    for (const u of p.imagens ?? [])
      if (ehPlanta(`${p.pasta} ${u}`.toLowerCase())) urls.push(u)
  urls.sort()
  for (const url of urls.slice(0, POR_EMPREENDIMENTO))
    fila.push({ projeto: doc.projeto, url, arquivo: decodeURIComponent(url.split('/').pop()) })
}

console.log(`PILOTO — ${MODEL} — ${fila.length} plantas de ${ALVOS.length} empreendimentos\n`)

const resultados = []
for (let i = 0; i < fila.length; i += PARALELO) {
  const lote = fila.slice(i, i + PARALELO)
  const saida = await Promise.all(
    lote.map(async (item) => ({ ...item, ...(await lerPlanta(item.url)) })),
  )
  for (const r of saida) {
    resultados.push(r)
    if (r.erro) {
      console.log(`  ERRO  ${r.arquivo} -> ${r.erro}`)
      continue
    }
    const L = r.leitura
    const area = L.area_privativa_m2 ?? L.area_total_m2
    console.log(
      `  ${L.tipo.padEnd(12)} ${String(area ?? '-').padStart(7)} m2  ` +
        `${String(L.dormitorios ?? '-')}dorm ${String(L.vagas ?? '-')}vg  ` +
        `[${L.confianca}]  ${r.arquivo.slice(0, 58)}`,
    )
  }
  console.log(`  -- ${Math.min(i + PARALELO, fila.length)}/${fila.length}`)
}

const ok = resultados.filter((r) => !r.erro)
const unidades = ok.filter((r) => r.leitura.tipo === 'unidade')
const comArea = unidades.filter(
  (r) => r.leitura.area_privativa_m2 != null || r.leitura.area_total_m2 != null,
)
const altaConf = comArea.filter((r) => r.leitura.confianca === 'alta')
const tIn = ok.reduce((s, r) => s + (r.tokens_in || 0), 0)
const tOut = ok.reduce((s, r) => s + (r.tokens_out || 0), 0)

console.log(`\n===== RESULTADO =====`)
console.log(`processadas ............. ${ok.length}/${fila.length} (${resultados.length - ok.length} erro)`)
console.log(`plantas de UNIDADE ...... ${unidades.length}`)
console.log(`  com metragem lida ..... ${comArea.length}`)
console.log(`  confianca ALTA ........ ${altaConf.length}`)
console.log(`descartadas (implanta/pav/area comum/outro) ... ${ok.length - unidades.length}`)
console.log(`tokens: ${tIn} in / ${tOut} out  |  media ${Math.round(tIn / (ok.length || 1))} in por planta`)
console.log(`tempo medio ............. ${Math.round(ok.reduce((s, r) => s + (r.ms || 0), 0) / (ok.length || 1))} ms`)

fs.writeFileSync('/tmp/piloto-plantas-resultado.json', JSON.stringify(resultados, null, 2))
console.log(`\ndetalhe completo -> /tmp/piloto-plantas-resultado.json`)
