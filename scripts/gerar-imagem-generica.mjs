/**
 * Gera a imagem genérica usada no card de imóvel SEM FOTO (pedido Abyara
 * 05/08/2026 — Ygor: "incluir imagem genérica com 20% de opacidade para imóveis
 * sem imagem"; Eric confirmou em 05/08 que quer imagem de IA, não a logo).
 *
 * Roda UMA vez e salva em public/. Não é chamado em runtime — o site serve o
 * arquivo estático.
 *
 * Requisito de conteúdo: NÃO pode parecer a fachada de um empreendimento real.
 * O site já teve esse problema com um pool de fotos genéricas, que mostrava o
 * prédio de outro imóvel no card de quem não tinha foto. Por isso o prompt pede
 * ilustração arquitetônica abstrata, sem marca, sem texto e sem pessoas.
 *
 * Uso: node scripts/gerar-imagem-generica.mjs
 */
import fs from 'node:fs'

const MODEL = 'gemini-3-pro-image-preview'
const SAIDA = 'public/imovel-sem-foto.png'

const cofre = fs.readFileSync(`${process.env.HOME}/.jarvis/chaves/gaby.env`, 'utf8')
const KEY = cofre.match(/^GEMINI_API_KEY=(.+)$/m)?.[1].trim()

const PROMPT = `Ilustração arquitetônica minimalista e elegante de um edifício residencial moderno,
vista de baixo para cima, linhas limpas e geométricas, varandas e grandes painéis de vidro.

Requisitos:
- Estilo: desenho arquitetônico/linhas técnicas estilizadas, NÃO uma fotografia.
- Paleta: tons de azul-marinho e cinza sobre fundo claro, monocromática e sóbria.
- Composição centralizada, com margem generosa nas bordas.
- SEM texto, SEM logotipo, SEM marca, SEM pessoas, SEM carros, SEM placas.
- Não deve parecer um edifício real identificável — é um símbolo genérico de imóvel.
- Traço leve: a imagem será exibida a 20% de opacidade como marca d'água,
  então precisa continuar legível quando bem clara.
- Proporção quadrada.`

const r = await fetch(
  `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${KEY}`,
  {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: PROMPT }] }],
      generationConfig: { responseModalities: ['IMAGE'] },
    }),
  },
)

if (!r.ok) {
  console.error(`erro ${r.status}:`, (await r.text()).slice(0, 500))
  process.exit(1)
}

const j = await r.json()
const parts = j.candidates?.[0]?.content?.parts ?? []
const img = parts.find((p) => p.inlineData || p.inline_data)
if (!img) {
  console.error('resposta sem imagem:', JSON.stringify(j).slice(0, 500))
  process.exit(1)
}
const dados = (img.inlineData ?? img.inline_data).data
fs.writeFileSync(SAIDA, Buffer.from(dados, 'base64'))
console.log(`salvo: ${SAIDA} (${Math.round(fs.statSync(SAIDA).size / 1024)} KB)`)
