import type { PropertyGateway } from '@/domain/gateways'
import type {
  IProperty,
  IPropertySearchParams,
  IPropertySearchResult,
  PropertyPurpose,
  PropertyType,
} from '@/domain/models'
import { getMongoClient } from '@/lib/mongodb'

/**
 * Gateway do site "Abyara Prontos". A fonte-da-verdade é o catálogo migrado da
 * Kenlo pro Mongo (`ABY-SITE.catalogo_imoveis_prontos`, fotos no R2) pelo script
 * `scripts/ingest-kenlo-to-r2.mjs`. Cada doc é UMA unidade pronta (não é
 * empreendimento com tipologias), então NÃO agrupamos — 1 doc = 1 card.
 *
 * Espelha o AbyaraPropertyGateway (mesma UI/IProperty), só troca a origem:
 * planilha/SDR → Mongo. Fail-open: sem Mongo, o site sobe com catálogo vazio
 * em vez de quebrar.
 */
const DB = process.env.PRONTOS_MONGO_DB || 'ABY-SITE'
const COLLECTION = process.env.PRONTOS_COLLECTION || 'catalogo_imoveis_prontos'
// Só imóveis com pelo menos uma foto (qualidade do card). Flip p/ false mostra
// todos, mesmo sem foto. Mesma decisão do ONLY_WITH_IMAGES do Abyara.
const ONLY_WITH_PHOTOS = true
const TTL = 60 * 1000 // 1 min

interface CatalogPhoto {
  r2_url?: string
  order?: number
  highlight?: boolean
}

interface CatalogDoc {
  reference: string
  id_kenlo?: number
  title?: string | null
  /** Título editado no painel (tem prioridade sobre o composto/empreendimento). */
  title_site?: string | null
  type?: string | null
  usage?: string | null
  transaction?: { sale?: boolean; rent?: boolean }
  price?: {
    sale?: number
    rent?: number
    sale_avg_m2?: number
    condo?: number
    iptu?: number
  }
  area?: { useful?: number; built?: number }
  rooms?: {
    bedrooms?: number
    suites?: number
    bathrooms?: number
    garages?: number
  }
  address?: {
    street?: string | null
    complement?: string | null
    neighborhood?: string | null
    city?: string | null
    state?: string | null
    lat?: number
    lng?: number
  }
  enterprise?: { id?: string | null; name?: string | null } | null
  broker?: { id?: string | null; name?: string | null } | null
  description?: string | null
  characteristics?: unknown[]
  /** Presença no feed da Kenlo (mantido só pelo sync — true=listado, false=saiu). */
  active?: boolean
  /** Ativo/inativo escolhido no painel. Quando presente, MANDA sobre `active` —
   *  assim o sync automático (Kenlo→Mongo) nunca reativa algo que o admin
   *  escondeu de propósito. `null`/ausente = segue o Kenlo. */
  active_override?: boolean | null
  fotos?: CatalogPhoto[]
  fotos_count?: number
  /** Vídeo do imóvel (URL no R2). Só o painel grava — a Kenlo não manda vídeo,
   *  então o sync automático nunca sobrescreve este campo. */
  video?: string
  source?: string
}

const BRL = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  maximumFractionDigits: 0,
})

function formatBRL(value?: number): string {
  return typeof value === 'number' && value > 0 ? BRL.format(value) : ''
}

function priceNumber(value: string): number {
  const n = Number(value.replace(/[^\d]/g, ''))
  return Number.isFinite(n) && n > 0 ? n : Number.POSITIVE_INFINITY
}

/** usage_type da Kenlo (pt-BR livre) → enum PropertyType do front. */
function mapType(usageType?: string | null): PropertyType {
  const t = (usageType || '').toLowerCase()
  if (t.includes('cobertura')) return 'cobertura'
  if (t.includes('casa') || t.includes('sobrado')) return 'casa'
  if (t.includes('terreno') || t.includes('lote')) return 'terreno'
  if (
    t.includes('comercial') ||
    t.includes('sala') ||
    t.includes('loja') ||
    t.includes('galp') ||
    t.includes('conjunto')
  )
    return 'comercial'
  if (
    t.includes('rural') ||
    t.includes('chác') ||
    t.includes('sítio') ||
    t.includes('sitio') ||
    t.includes('fazenda')
  )
    return 'rural'
  return 'apartamento'
}

const TYPE_LABEL: Record<PropertyType, string> = {
  apartamento: 'Apartamento',
  casa: 'Casa',
  cobertura: 'Cobertura',
  terreno: 'Terreno',
  comercial: 'Comercial',
  rural: 'Rural',
}

function toStrings(arr?: unknown[]): string[] {
  if (!Array.isArray(arr)) return []
  return arr
    .map((c) => {
      if (typeof c === 'string') return c
      if (c && typeof c === 'object' && 'name' in c) {
        return String((c as { name: unknown }).name ?? '')
      }
      return ''
    })
    .filter((s) => s.trim().length > 0)
}

function normalizeText(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .trim()
}

/** Mapeia o doc do catálogo pro IProperty que a UI (compartilhada) consome. */
function toProperty(doc: CatalogDoc): IProperty {
  const type = mapType(doc.type)
  const neighborhood = doc.address?.neighborhood || ''
  const city = doc.address?.city || 'São Paulo'
  const state = doc.address?.state || 'SP'

  const fotos = (doc.fotos || [])
    .filter((f): f is CatalogPhoto & { r2_url: string } => !!f?.r2_url)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((f) => f.r2_url)

  // Título do card: NÃO usar doc.title — na migração ele virou a 1ª linha da
  // descrição truncada (ex.: "Imponente apartamento de alto padrão, projetado
  // para..."), às vezes com buracos ("por  - Santana"). Compomos algo limpo e
  // consistente ("Apartamento de 3 quartos em Planalto Paulista"). Nome de
  // empreendimento, quando existir, tem prioridade. A descrição completa segue
  // em `description` (página de detalhe).
  const beds = doc.rooms?.bedrooms || 0
  const bedsPart = beds > 0 ? ` de ${beds} quarto${beds > 1 ? 's' : ''}` : ''
  const localPart = neighborhood ? ` em ${neighborhood}` : ''
  const composed = `${TYPE_LABEL[type]}${bedsPart}${localPart}`
  // Título editado no painel manda. Senão, nome do empreendimento (se tiver letra
  // de verdade — a base tem placeholder "---"). Senão, o composto.
  const custom = doc.title_site?.trim()
  const enterprise = doc.enterprise?.name?.trim()
  const title =
    custom ||
    (enterprise && /[a-zA-ZÀ-ÿ]/.test(enterprise) ? enterprise : composed)

  // Finalidade vem do PREÇO, não de transaction.sale/rent: a Kenlo não devolve
  // is_sale/is_rent (sempre ausentes → o ingest gravou transaction tudo false).
  // A verdade é sale_price/rent_price (121 imóveis têm rent_price>0).
  const saleValue = doc.price?.sale || 0
  const rentValue = doc.price?.rent || 0
  const purpose: PropertyPurpose[] = []
  if (saleValue > 0) purpose.push('comprar')
  if (rentValue > 0) purpose.push('alugar')

  return {
    id: doc.reference,
    code: doc.reference,
    title,
    location: [neighborhood, city].filter(Boolean).join(', '),
    address: [doc.address?.street, doc.address?.complement]
      .filter(Boolean)
      .join(', '),
    neighborhood,
    city,
    state,
    image: fotos[0] || '',
    images: fotos,
    video: doc.video?.trim() || undefined,
    area: doc.area?.useful || doc.area?.built || 0,
    bedrooms: doc.rooms?.bedrooms || 0,
    bathrooms: doc.rooms?.bathrooms || 0,
    parking: doc.rooms?.garages || 0,
    suites: doc.rooms?.suites || 0,
    salePrice: formatBRL(doc.price?.sale),
    rentPrice: formatBRL(doc.price?.rent),
    badges: [],
    type,
    purpose: purpose.length ? purpose : ['comprar'],
    description: doc.description || '',
    condominiumFee: formatBRL(doc.price?.condo) || undefined,
    iptu: formatBRL(doc.price?.iptu) || undefined,
    valorM2: formatBRL(doc.price?.sale_avg_m2) || undefined,
    typologyCount: 1,
    // Catálogo de prontos: todos entregues. Marca 'Pronto' pra bater com
    // matchesCategory/stageRank e o filtro de categoria do site.
    entrega: 'Pronto',
    amenities: toStrings(doc.characteristics),
    latitude: doc.address?.lat || undefined,
    longitude: doc.address?.lng || undefined,
    brokerName: doc.broker?.name || undefined,
    kenloId: doc.id_kenlo ? String(doc.id_kenlo) : undefined,
    agentId: doc.broker?.id ? String(doc.broker.id) : '',
    createdAt: '',
  }
}

let cache: { at: number; docs: CatalogDoc[] } | null = null

/** Invalida o cache do catálogo (chamado após escrita no painel — reflete na hora). */
export function invalidateProntosCatalogCache(): void {
  cache = null
}

async function loadDocs(): Promise<CatalogDoc[]> {
  if (cache && Date.now() - cache.at < TTL) return cache.docs
  try {
    const client = await getMongoClient()
    // Ativo efetivo: override do painel manda; senão, segue a presença na Kenlo
    // (active !== false). Ver isEffectivelyActive().
    const filter: Record<string, unknown> = {
      $or: [
        { active_override: true },
        {
          active_override: { $in: [null, undefined] },
          active: { $ne: false },
        },
      ],
    }
    if (ONLY_WITH_PHOTOS) filter.fotos_count = { $gt: 0 }
    const raw = await client
      .db(DB)
      .collection(COLLECTION)
      .find(filter, { projection: { _id: 0 } })
      .toArray()
    const docs = raw
      .map((d) => d as unknown as CatalogDoc)
      .filter((d) => !!d.reference)
    cache = { at: Date.now(), docs }
    return docs
  } catch (error) {
    console.error('[ProntosPropertyGateway] erro ao carregar catalogo', error)
    // Fail-open: sem Mongo (ou erro), devolve o cache antigo ou lista vazia —
    // o site sobe com catálogo vazio em vez de quebrar.
    return cache?.docs ?? []
  }
}

export class ProntosPropertyGateway implements PropertyGateway {
  async searchProperties(
    params: IPropertySearchParams,
  ): Promise<IPropertySearchResult> {
    const { filters, page, perPage } = params

    // Tudo aqui é imóvel pronto. Se o usuário pedir explicitamente lançamentos,
    // este tenant não tem nada a oferecer.
    if (filters.category === 'lancamentos') {
      return { properties: [], total: 0, page, totalPages: 1 }
    }
    // Site é focado em compra; aluguel só se pedido explicitamente. Temporada
    // não existe no catálogo.
    if (filters.purpose === 'temporada') {
      return { properties: [], total: 0, page, totalPages: 1 }
    }

    const abcCities = new Set([
      'santo andre',
      'sao bernardo do campo',
      'sao caetano do sul',
      'diadema',
      'maua',
      'ribeirao pires',
      'rio grande da serra',
    ])

    const all = (await loadDocs()).map(toProperty)
    const wantRent = filters.purpose === 'alugar'

    let result = all.filter((p) =>
      wantRent ? p.purpose.includes('alugar') : p.purpose.includes('comprar'),
    )

    if (filters.region === 'sao-paulo') {
      result = result.filter((p) => normalizeText(p.city) === 'sao paulo')
    } else if (filters.region === 'abc') {
      result = result.filter((p) => abcCities.has(normalizeText(p.city)))
    }

    if (filters.type?.length) {
      const types = new Set(filters.type)
      result = result.filter((p) => types.has(p.type))
    }
    if (filters.bedrooms) {
      result = result.filter((p) => p.bedrooms >= filters.bedrooms!)
    }
    if (filters.parking) {
      result = result.filter((p) => p.parking >= filters.parking!)
    }
    const priceOf = (p: IProperty) =>
      priceNumber(wantRent ? p.rentPrice : p.salePrice)
    if (filters.minPrice) {
      result = result.filter((p) => priceOf(p) >= filters.minPrice!)
    }
    if (filters.maxPrice) {
      result = result.filter((p) => priceOf(p) <= filters.maxPrice!)
    }
    if (filters.minArea) {
      result = result.filter((p) => p.area >= filters.minArea!)
    }
    if (filters.maxArea) {
      result = result.filter((p) => p.area <= filters.maxArea!)
    }
    if (filters.neighborhood) {
      const n = normalizeText(filters.neighborhood)
      result = result.filter((p) => normalizeText(p.neighborhood).includes(n))
    }
    if (filters.city) {
      const c = normalizeText(filters.city)
      result = result.filter((p) => normalizeText(p.city).includes(c))
    }
    if (filters.query) {
      const q = normalizeText(filters.query)
      // Inclui o código/reference — o site real (abyaraprontos.com.br) tem um
      // campo dedicado de "busca por código"; aqui é o mesmo texto livre.
      result = result.filter((p) =>
        [p.title, p.neighborhood, p.address, p.description, p.code].some((f) =>
          normalizeText(f || '').includes(q),
        ),
      )
    }

    const sortBy = params.sortBy ?? 'relevance'
    if (sortBy === 'price_asc') {
      result.sort((a, b) => priceOf(a) - priceOf(b))
    } else if (sortBy === 'price_desc') {
      result.sort((a, b) => priceOf(b) - priceOf(a))
    } else {
      // relevance/newest: listagens com mais fotos primeiro (deterministc).
      result.sort(
        (a, b) =>
          b.images.length - a.images.length || a.id.localeCompare(b.id),
      )
    }

    const start = (page - 1) * perPage
    const properties = result.slice(start, start + perPage)
    return {
      properties,
      total: result.length,
      page,
      totalPages: Math.max(1, Math.ceil(result.length / perPage)),
    }
  }

  async getPropertyById(id: string): Promise<IProperty | null> {
    const hit = (await loadDocs()).find((d) => d.reference === id)
    return hit ? toProperty(hit) : null
  }
}
