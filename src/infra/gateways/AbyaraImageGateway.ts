import { MONGO_DB, getMongoClient } from '@/lib/mongodb'

/**
 * Imagens reais dos empreendimentos (MongoDB ABY-SITE).
 *
 * Schema atual (jul/2026): UMA coleção `imoveis`, um doc por empreendimento:
 *   { projeto: "Nurban Campo Belo", pastas: [ { pasta, imagens: [urls R2] }, ... ] }
 * (Antes eram ~500 coleções, uma por empreendimento — mudou para esta forma
 * achatada; por isso este gateway carrega a coleção inteira uma vez e casa em
 * memória.)
 *
 * Aqui a gente: (1) casa o nome do imóvel (planilha/SDR) com o `projeto` certo
 * por tokens tolerantes a acento corrompido; (2) escolhe só imagens que são
 * FOTO DE PRÉDIO (pasta Fachada/Imagens/Fotos), descartando logo/planta/banner/
 * marketing; (3) descarta URLs com acento corrompido (`%EF%BF%BD`) que dão 404.
 */
const DB = MONGO_DB
const COLLECTION = 'imoveis'
const TTL = 10 * 60 * 1000 // 10 min

// ───────────────────────── matching nome → projeto ─────────────────────────
const STOP = new Set([
  'de',
  'da',
  'do',
  'das',
  'dos',
  'e',
  'a',
  'o',
  'residencial',
  'residence',
  'offices',
  'office',
  'home',
  'ex',
  'edificio',
  'ed',
  'by',
  'the',
  'em',
])

function fold(s: string): string {
  return (s || '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/�/g, '')
    .toLowerCase()
}

function tokens(s: string): string[] {
  return fold(s)
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 2 && !STOP.has(t))
}

function isSubsequence(a: string, b: string): boolean {
  let i = 0
  for (const ch of b) {
    if (ch === a[i]) i++
    if (i === a.length) return true
  }
  return i === a.length
}

/**
 * Dois tokens casam se um é subsequência do outro E têm tamanho parecido
 * (>=70%). Tolera acento corrompido (ç→�) sem casar palavra curta alheia.
 *
 * O piso de 3 caracteres existe pra "ex"/"by" não casarem com palavra alheia —
 * mas ele descartava empreendimento com SIGLA de 2 letras: "VP Moema" e "RW
 * Boutique Apartments" tinham foto no ABY-SITE (VP Moema, 68 fotos) e nunca
 * apareciam no site, porque o token "vp"/"rw" reprovava e o `every()` derrubava
 * o empreendimento inteiro. Token curto agora casa por IGUALDADE EXATA — que é
 * o caso da sigla —, sem reabrir a porta pra subsequência frouxa.
 */
function tokenMatch(pt: string, ct: string): boolean {
  if (pt === ct) return true
  const [s, l] = pt.length <= ct.length ? [pt, ct] : [ct, pt]
  return s.length >= 3 && s.length >= 0.7 * l.length && isSubsequence(s, l)
}

// ─────────────────────── imagens boas de um projeto ────────────────────────
// Marketing / não-foto-de-prédio → fora.
// Nota: 'reduzid' NÃO entra aqui — pastas "Imagens Reduzida" têm fachada real
// (versão menor do render), só menor resolução. Cortá-las escondia imóvel (ex.: Camino).
const BAD =
  /(logo|planta|implanta|enxoval|banner|whats|ficha|video|campanha|teaser|email|mkt|obsolet|apresenta|online|slide)/
// Foto de prédio (quanto maior o score, melhor p/ capa).
function imageScore(pasta: string, filename: string): number {
  const hay = `${pasta} ${filename}`
  if (hay.includes('�')) return -1 // acento corrompido → 404
  if (BAD.test(hay)) return -1
  if (/fachada|facade|entrada/.test(hay)) return 100
  if (/imagem|imagens\s*finais|perspectiv|decorad|render|cena|living/.test(hay))
    return 70
  if (/imagens|fotos?|areas?\s*comuns?|apartament/.test(hay)) return 50
  return -1 // não é claramente foto de prédio → ignora (segurança)
}

/**
 * Planta (o desenho da unidade) — o oposto de `imageScore`: aqui a gente QUER o
 * que ele descarta. Fica separado porque planta não serve de capa de card; ela
 * aparece na seção "Plantas e tipologias" da ficha.
 *
 * `implanta` (implantação = mapa do terreno) fica fora, e o resto do lixo de
 * marketing também. Em 04/08/2026: 41 dos 107 empreendimentos da carteira têm
 * planta no ABY-SITE, com 561 arquivos.
 */
function isPlanta(pasta: string, filename: string): boolean {
  const hay = `${pasta} ${filename}`
  if (hay.includes('�')) return false // acento corrompido → 404
  if (!/planta/.test(hay)) return false
  if (/implanta/.test(hay)) return false
  // Material de divulgação que só cita "planta" no nome.
  if (/logo|banner|whats|campanha|teaser|email|mkt|slide|obsolet/.test(hay)) {
    return false
  }
  return true
}

interface Pasta {
  pasta: string
  imagens: string[]
}
interface Projeto {
  projeto: string
  toks: string[]
  /** URLs de foto de prédio já filtradas/ordenadas (capa primeiro). Pré-computado
   *  no load pra o match poder preferir a pasta que TEM foto (há duplicadas). */
  usable: string[]
  /** URLs de PLANTA do empreendimento (ver isPlanta). Vazio quando não há. */
  plantas: string[]
}

let projetosCache: { at: number; data: Projeto[] } | null = null

/** Carrega a coleção `imoveis` inteira (550 docs) uma vez, com cache de 10min. */
async function loadProjetos(): Promise<Projeto[]> {
  if (projetosCache && Date.now() - projetosCache.at < TTL) {
    return projetosCache.data
  }
  const client = await getMongoClient()
  const docs = await client
    .db(DB)
    .collection(COLLECTION)
    .find({}, { projection: { _id: 0, projeto: 1, pastas: 1 } })
    .toArray()

  const data: Projeto[] = docs.map((doc) => {
    const projeto = String((doc as { projeto?: unknown }).projeto ?? '')
    const rawPastas = (doc as { pastas?: unknown }).pastas
    const pastas: Pasta[] = Array.isArray(rawPastas)
      ? rawPastas
          .filter(
            (p): p is Record<string, unknown> => !!p && typeof p === 'object',
          )
          .map((p) => ({
            pasta: String(p.pasta ?? ''),
            imagens: Array.isArray(p.imagens)
              ? p.imagens.filter((x): x is string => typeof x === 'string')
              : [],
          }))
      : []
    return {
      projeto,
      toks: tokens(projeto),
      usable: usableImages(pastas),
      plantas: plantaImages(pastas),
    }
  })
  projetosCache = { at: Date.now(), data }
  return data
}

/**
 * Melhor projeto p/ um nome.
 *
 * 1) ESTRITO: TODOS os tokens do imóvel casam com o projeto (nomes ~iguais).
 * 2) CONTENÇÃO (fallback): o nome do PROJETO (>=2 tokens) está inteiro dentro do
 *    nome do imóvel. Pega FASES do mesmo empreendimento — ex.: "Parque Global
 *    V3rso/PGR/Imperial" → pasta "Parque Global".
 *
 * Em ambos, quando vários projetos casam (há pastas DUPLICADAS pro mesmo imóvel,
 * ex.: "Moema Vida Nova" c/ fotos e "Vida Nova Moema" só com enxoval), prefere o
 * que TEM foto utilizável; depois desempata pelo nome mais parecido/específico.
 */
function bestProjeto(name: string, projetos: Projeto[]): Projeto | null {
  const pt = tokens(name)
  if (!pt.length) return null

  // 1) Estrito — prefere com foto (usable), depois tamanho mais parecido.
  let best: Projeto | null = null
  for (const p of projetos) {
    if (!pt.every((t) => p.toks.some((ct) => tokenMatch(t, ct)))) continue
    if (!best) {
      best = p
    } else if (p.usable.length > best.usable.length) {
      best = p
    } else if (p.usable.length === best.usable.length) {
      const be = Math.abs(best.toks.length - pt.length)
      const pe = Math.abs(p.toks.length - pt.length)
      if (pe < be) best = p
    }
  }
  if (best) return best

  // 2) Contenção (projeto ⊆ nome, >=2 tokens) — prefere com foto, depois mais específico.
  let contained: Projeto | null = null
  for (const p of projetos) {
    if (p.toks.length < 2) continue
    if (!p.toks.every((ct) => pt.some((t) => tokenMatch(t, ct)))) continue
    if (!contained) {
      contained = p
    } else if (p.usable.length > contained.usable.length) {
      contained = p
    } else if (
      p.usable.length === contained.usable.length &&
      p.toks.length > contained.toks.length
    ) {
      contained = p
    }
  }
  return contained
}

/** URLs de foto de prédio de um projeto, ordenadas (capa primeiro), sem repetir. */
function usableImages(pastas: Pasta[]): string[] {
  const scored: { url: string; score: number }[] = []
  for (const d of pastas) {
    const pasta = fold(d.pasta)
    for (const raw of d.imagens) {
      if (typeof raw !== 'string') continue
      if (raw.includes('%EF%BF%BD') || raw.includes('�')) continue // 404
      let fname = ''
      try {
        fname = fold(decodeURIComponent(raw.split('/').pop() ?? ''))
      } catch {
        fname = fold(raw.split('/').pop() ?? '')
      }
      const score = imageScore(pasta, fname)
      if (score > 0) scored.push({ url: raw, score })
    }
  }
  scored.sort((a, b) => b.score - a.score)
  const seen = new Set<string>()
  const urls: string[] = []
  for (const s of scored) {
    if (!seen.has(s.url)) {
      seen.add(s.url)
      urls.push(s.url)
    }
  }
  return urls
}

/** URLs de PLANTA de um projeto, em ordem alfabética do arquivo (Studio → maiores). */
function plantaImages(pastas: Pasta[]): string[] {
  const achadas: { url: string; nome: string }[] = []
  for (const d of pastas) {
    const pasta = fold(d.pasta)
    for (const raw of d.imagens) {
      if (typeof raw !== 'string') continue
      if (raw.includes('%EF%BF%BD') || raw.includes('�')) continue // 404
      let fname = ''
      try {
        fname = fold(decodeURIComponent(raw.split('/').pop() ?? ''))
      } catch {
        fname = fold(raw.split('/').pop() ?? '')
      }
      if (isPlanta(pasta, fname)) achadas.push({ url: raw, nome: fname })
    }
  }
  // Ordena pelo nome do arquivo: costuma trazer a metragem e agrupa as variações
  // da mesma planta (…_R03, …_R04) uma do lado da outra.
  achadas.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
  const seen = new Set<string>()
  return achadas
    .filter((p) => !seen.has(p.url) && seen.add(p.url))
    .map((p) => p.url)
}

/**
 * Nome do empreendimento → URLs das PLANTAS dele. Só entram nomes com ≥1 planta.
 *
 * ⚠️ São as plantas DO EMPREENDIMENTO, não de uma tipologia específica: não existe
 * no dado nada que ligue planta ↔ tipologia. Tentar casar pela metragem do nome do
 * arquivo foi medido em 04/08/2026 e acerta só 19% das tipologias, com erro grosseiro
 * (o VP Moema casava 4 tipologias diferentes na MESMA planta de studio) — ou seja,
 * produziria a informação inventada que a Abyara justamente reclamou. Enquanto não
 * houver curadoria, a ficha mostra a galeria de plantas sem prometer o vínculo.
 */
export async function getPlantasForNames(
  names: string[],
): Promise<Map<string, string[]>> {
  const out = new Map<string, string[]>()
  let projetos: Projeto[]
  try {
    projetos = await loadProjetos()
  } catch {
    return out
  }
  for (const name of new Set(names)) {
    const p = bestProjeto(name, projetos)
    if (p?.plantas.length) out.set(name, p.plantas)
  }
  return out
}

/**
 * Dado um conjunto de nomes de empreendimento, retorna nome → URLs de foto de
 * prédio REAIS (ordenadas, capa primeiro). Só inclui nomes que têm ≥1 foto boa.
 */
export async function getImagesForNames(
  names: string[],
): Promise<Map<string, string[]>> {
  const out = new Map<string, string[]>()
  let projetos: Projeto[]
  try {
    projetos = await loadProjetos()
  } catch {
    return out // sem Mongo → ninguém tem imagem (caller decide)
  }

  for (const name of new Set(names)) {
    const p = bestProjeto(name, projetos)
    if (p && p.usable.length) out.set(name, p.usable)
  }
  return out
}

/**
 * Registra fotos reais de um empreendimento (upsert por `projeto` EXATO — o nome
 * deve bater com o `title`/`name` do SDR pra `bestProjeto` casar direto, sem
 * depender do fuzzy match). Usado quando as fotos vêm de fora do fluxo normal
 * (ex.: extraídas do PDF/booking do incorporador) — o painel ainda não tem UI
 * pra isso, só a API. Invalida o cache local pra refletir na hora.
 */
export async function upsertProjectImages(
  projeto: string,
  pasta: string,
  imagens: string[],
): Promise<void> {
  const client = await getMongoClient()
  await client
    .db(DB)
    .collection(COLLECTION)
    .updateOne(
      { projeto },
      { $set: { projeto, pastas: [{ pasta, imagens }] } },
      { upsert: true },
    )
  projetosCache = null
}
