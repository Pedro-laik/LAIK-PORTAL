import { getTenantConfig } from '@/infra/config/tenant'
import { MONGO_DB, getMongoClient } from '@/lib/mongodb'

/**
 * Destaques da home (carrossel "Empreendimentos em destaque") — configurável no
 * painel. Guardado em `ABY-SITE.config`. Cada item = slug do empreendimento
 * (= id do imóvel) + legenda opcional + foto escolhida.
 *
 * ⚠️ A CHAVE É POR TENANT. Os catálogos são disjuntos (Lançamentos usa slug de
 * nome, "quintessence-campo-belo"; Prontos usa referência, "AP0031"), então uma
 * chave só fazia os destaques de um sobrescreverem os do outro e o carrossel do
 * vizinho cair no fallback. Abyara mantém a chave histórica `home_featured` (não
 * precisa migrar nada); tenants novos ganham sufixo.
 *
 * O carrossel LÊ isto (via /api/featured, público) e o painel ESCREVE (via
 * /api/painel/destaques, com senha). Cache curto pra refletir rápido no site.
 */
const DB = MONGO_DB
const COLLECTION = 'config'
const TTL = 60 * 1000 // 1 min

function featuredKey(): string {
  const { tenant } = getTenantConfig()
  return tenant === 'abyara' || tenant === 'kenlo'
    ? 'home_featured'
    : `home_featured_${tenant}`
}

export interface FeaturedItem {
  slug: string
  caption: string
  /** Foto ESCOLHIDA no painel pra este slide. Vazio => o carrossel usa a capa
   *  padrão do imóvel (primeira foto). Guardamos a URL (não o índice) porque a
   *  ordem das fotos pode mudar num sync — o índice apontaria pra outra imagem. */
  image?: string
}

let cache: { at: number; items: FeaturedItem[] } | null = null

function sanitize(raw: unknown): FeaturedItem[] {
  if (!Array.isArray(raw)) return []
  const out: FeaturedItem[] = []
  for (const it of raw) {
    const slug =
      typeof (it as FeaturedItem)?.slug === 'string'
        ? (it as FeaturedItem).slug.trim()
        : ''
    if (!slug) continue
    const caption =
      typeof (it as FeaturedItem)?.caption === 'string'
        ? (it as FeaturedItem).caption.trim()
        : ''
    // Só aceita URL http(s) — evita gravar caminho quebrado ou javascript:.
    const rawImage =
      typeof (it as FeaturedItem)?.image === 'string'
        ? (it as FeaturedItem).image!.trim()
        : ''
    const image = /^https?:\/\//i.test(rawImage) ? rawImage : ''
    if (!out.some((x) => x.slug === slug)) {
      out.push(image ? { slug, caption, image } : { slug, caption })
    }
  }
  return out
}

export async function getFeatured(): Promise<FeaturedItem[]> {
  if (cache && Date.now() - cache.at < TTL) return cache.items
  try {
    const client = await getMongoClient()
    const doc = await client
      .db(DB)
      .collection(COLLECTION)
      .findOne<{ items?: unknown }>({ key: featuredKey() })
    const items = sanitize(doc?.items)
    cache = { at: Date.now(), items }
    return items
  } catch {
    return cache?.items ?? []
  }
}

export async function setFeatured(raw: unknown): Promise<FeaturedItem[]> {
  const items = sanitize(raw)
  const key = featuredKey()
  const client = await getMongoClient()
  await client
    .db(DB)
    .collection(COLLECTION)
    .updateOne(
      { key },
      { $set: { key, items, updatedEm: new Date().toISOString() } },
      { upsert: true },
    )
  cache = { at: Date.now(), items }
  return items
}
