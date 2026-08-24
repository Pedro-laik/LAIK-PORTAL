import { invalidateProntosCatalogCache } from '@/infra/gateways/ProntosPropertyGateway'
import { MONGO_DB, getMongoClient } from '@/lib/mongodb'
import type { Filter } from 'mongodb'

/**
 * CRUD administrativo do catálogo Prontos (`ABY-SITE.catalogo_imoveis_prontos`),
 * usado pelo painel. É a contraparte de ESCRITA do ProntosPropertyGateway (que só
 * lê). Como a Abyara está saindo da Kenlo, este catálogo é a fonte-da-verdade e o
 * painel precisa editar/criar/apagar imóvel-a-imóvel (1 doc = 1 imóvel, chave
 * `reference`).
 *
 * Toda escrita invalida o cache do gateway de leitura (reflete no site na hora).
 */
const DB = process.env.PRONTOS_MONGO_DB || MONGO_DB
const COLLECTION = process.env.PRONTOS_COLLECTION || 'catalogo_imoveis_prontos'

/** Shape achatado que o painel edita (mapeado de/para o doc aninhado). */
export interface CatalogAdminItem {
  reference: string
  /** Título do site (override). Vazio → o site compõe "Tipo em Bairro". */
  titleSite: string
  type: string
  salePrice: number
  rentPrice: number
  condoPrice: number
  iptu: number
  areaUseful: number
  bedrooms: number
  suites: number
  bathrooms: number
  garages: number
  street: string
  complement: string
  neighborhood: string
  city: string
  state: string
  description: string
  characteristics: string[]
  brokerName: string
  fotos: string[]
  /** URL do vídeo no R2 (sobe direto do navegador — ver /api/painel/video). */
  video: string
  active: boolean
  /** Só-leitura: origem ('kenlo' migrado vs 'painel' criado à mão). */
  source: string
}

export interface CatalogListParams {
  page: number
  perPage: number
  query?: string
  /** 'comprar' | 'alugar' — filtra por preço (>0). */
  purpose?: string
  /** true = só ativos, false = só inativos, undefined = todos (padrão admin). */
  active?: boolean
}

export interface CatalogListResult {
  items: CatalogAdminItem[]
  total: number
  page: number
  totalPages: number
}

function num(v: unknown): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

function str(v: unknown): string {
  return typeof v === 'string' ? v : v == null ? '' : String(v)
}

function strList(v: unknown): string[] {
  if (!Array.isArray(v)) return []
  return v
    .map((x) =>
      typeof x === 'string'
        ? x
        : x && typeof x === 'object' && 'name' in x
          ? str((x as { name: unknown }).name)
          : '',
    )
    .filter((s) => s.trim().length > 0)
}

/** Doc do Mongo → shape do painel. */
function toAdminItem(d: Record<string, unknown>): CatalogAdminItem {
  const price = (d.price as Record<string, unknown>) || {}
  const area = (d.area as Record<string, unknown>) || {}
  const rooms = (d.rooms as Record<string, unknown>) || {}
  const address = (d.address as Record<string, unknown>) || {}
  const broker = (d.broker as Record<string, unknown>) || {}
  const fotos = Array.isArray(d.fotos)
    ? (d.fotos as Array<Record<string, unknown>>)
        .filter((f) => f?.r2_url)
        .sort((a, b) => num(a.order) - num(b.order))
        .map((f) => str(f.r2_url))
    : []
  return {
    reference: str(d.reference),
    titleSite: str(d.title_site),
    type: str(d.type),
    salePrice: num(price.sale),
    rentPrice: num(price.rent),
    condoPrice: num(price.condo),
    iptu: num(price.iptu),
    areaUseful: num(area.useful),
    bedrooms: num(rooms.bedrooms),
    suites: num(rooms.suites),
    bathrooms: num(rooms.bathrooms),
    garages: num(rooms.garages),
    street: str(address.street),
    complement: str(address.complement),
    neighborhood: str(address.neighborhood),
    city: str(address.city),
    state: str(address.state),
    description: str(d.description),
    characteristics: strList(d.characteristics),
    brokerName: str(broker.name),
    fotos,
    video: str(d.video),
    // Override do painel manda; senão, segue a presença no feed da Kenlo. Mesmo
    // cálculo do ProntosPropertyGateway (site) — ver ali o porquê do campo
    // separado (o sync automático Kenlo→Mongo só toca `active`, nunca `active_override`).
    active:
      typeof d.active_override === 'boolean'
        ? d.active_override
        : d.active !== false,
    source: str(d.source) || 'kenlo',
  }
}

/** Patch parcial do painel → `$set` com dot-paths (só os campos enviados). */
function buildSet(patch: Partial<CatalogAdminItem>): Record<string, unknown> {
  const set: Record<string, unknown> = {}
  const map: Array<[keyof CatalogAdminItem, string]> = [
    ['titleSite', 'title_site'],
    ['type', 'type'],
    ['salePrice', 'price.sale'],
    ['rentPrice', 'price.rent'],
    ['condoPrice', 'price.condo'],
    ['iptu', 'price.iptu'],
    ['areaUseful', 'area.useful'],
    ['bedrooms', 'rooms.bedrooms'],
    ['suites', 'rooms.suites'],
    ['bathrooms', 'rooms.bathrooms'],
    ['garages', 'rooms.garages'],
    ['street', 'address.street'],
    ['complement', 'address.complement'],
    ['neighborhood', 'address.neighborhood'],
    ['city', 'address.city'],
    ['state', 'address.state'],
    ['description', 'description'],
    ['characteristics', 'characteristics'],
    // Campo do PAINEL: a Kenlo não manda vídeo, então o sync nunca sobrescreve.
    ['video', 'video'],
    // Vai pro override, NUNCA pro `active` cru — esse é do sync Kenlo→Mongo.
    ['active', 'active_override'],
  ]
  for (const [k, path] of map) {
    if (patch[k] !== undefined) set[path] = patch[k]
  }
  if (patch.brokerName !== undefined) set['broker.name'] = patch.brokerName
  // Preço define a finalidade (a Kenlo não manda is_sale/is_rent).
  if (patch.salePrice !== undefined)
    set['transaction.sale'] = patch.salePrice > 0
  if (patch.rentPrice !== undefined)
    set['transaction.rent'] = patch.rentPrice > 0
  if (patch.fotos !== undefined) {
    set.fotos = patch.fotos.map((url, i) => ({
      r2_url: url,
      order: i,
      highlight: i === 0,
    }))
    set.fotos_count = patch.fotos.length
  }
  return set
}

/** Lista paginada pro painel (inclui inativos por padrão). */
export async function listCatalogAdmin(
  params: CatalogListParams,
): Promise<CatalogListResult> {
  const { page, perPage } = params
  const client = await getMongoClient()
  const coll = client.db(DB).collection(COLLECTION)

  // $and de blocos — evita que dois filtros que precisam de $or (ativo efetivo +
  // busca textual) se sobrescrevam (cada um só pode ter UM `$or` por objeto).
  const and: Record<string, unknown>[] = []
  // Mesmo cálculo de "ativo efetivo" do site: override manda; senão, `active` cru.
  if (params.active === true) {
    and.push({
      $or: [
        { active_override: true },
        { active_override: { $in: [null, undefined] }, active: { $ne: false } },
      ],
    })
  }
  if (params.active === false) {
    and.push({
      $or: [
        { active_override: false },
        { active_override: { $in: [null, undefined] }, active: false },
      ],
    })
  }
  if (params.query?.trim()) {
    const rx = params.query.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    and.push({
      $or: [
        { title: { $regex: rx, $options: 'i' } },
        { title_site: { $regex: rx, $options: 'i' } },
        { reference: { $regex: rx, $options: 'i' } },
        { 'address.neighborhood': { $regex: rx, $options: 'i' } },
        { 'enterprise.name': { $regex: rx, $options: 'i' } },
      ],
    })
  }
  const filter: Filter<Record<string, unknown>> = and.length
    ? { $and: and }
    : {}
  if (params.purpose === 'comprar') filter['price.sale'] = { $gt: 0 }
  if (params.purpose === 'alugar') filter['price.rent'] = { $gt: 0 }

  const total = await coll.countDocuments(filter)
  const raw = await coll
    .find(filter, { projection: { _id: 0 } })
    .sort({ synced_at: -1, reference: 1 })
    .skip((page - 1) * perPage)
    .limit(perPage)
    .toArray()

  return {
    items: raw.map((d) => toAdminItem(d as Record<string, unknown>)),
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
  }
}

/** Um imóvel por reference (pra abrir no drawer de edição). */
export async function getCatalogAdmin(
  reference: string,
): Promise<CatalogAdminItem | null> {
  const client = await getMongoClient()
  const d = await client
    .db(DB)
    .collection(COLLECTION)
    .findOne({ reference }, { projection: { _id: 0 } })
  return d ? toAdminItem(d as Record<string, unknown>) : null
}

/** Atualiza um imóvel existente (patch parcial). Null se o reference não existir. */
export async function updateCatalogAdmin(
  reference: string,
  patch: Partial<CatalogAdminItem>,
): Promise<CatalogAdminItem | null> {
  const client = await getMongoClient()
  const coll = client.db(DB).collection(COLLECTION)
  const set = buildSet(patch)
  set.editadoEm = new Date()
  set.editadoVia = 'painel'
  const res = await coll.updateOne({ reference }, { $set: set })
  if (res.matchedCount === 0) return null
  invalidateProntosCatalogCache()
  return getCatalogAdmin(reference)
}

/** Cria um imóvel novo (origem 'painel'). Gera reference único. */
export async function createCatalogAdmin(
  patch: Partial<CatalogAdminItem>,
): Promise<CatalogAdminItem> {
  const client = await getMongoClient()
  const coll = client.db(DB).collection(COLLECTION)
  const reference = `SITE-${Date.now()}`
  // Insere o doc-base e aplica o resto via $set. Dot-paths (price.sale, etc.) só
  // são interpretados como aninhados pelo $set — num insert virariam campos com
  // ponto literal no nome (bug: preço/quartos/endereço não persistiam).
  await coll.insertOne({
    reference,
    source: 'painel',
    active: patch.active ?? true,
    fotos: [],
    fotos_count: 0,
    criadoEm: new Date(),
    editadoVia: 'painel',
  })
  const set = buildSet(patch)
  if (Object.keys(set).length > 0) {
    await coll.updateOne({ reference }, { $set: set })
  }
  invalidateProntosCatalogCache()
  const created = await getCatalogAdmin(reference)
  if (!created)
    throw new Error('createCatalogAdmin: falha ao reler o doc criado')
  return created
}

/** Liga/desliga o imóvel no site. Grava em `active_override` (não em `active`,
 *  que é do sync Kenlo→Mongo) — assim o sync nunca reverte a escolha do admin. */
export async function setCatalogActive(
  reference: string,
  active: boolean,
): Promise<boolean> {
  const client = await getMongoClient()
  const res = await client
    .db(DB)
    .collection(COLLECTION)
    .updateOne(
      { reference },
      {
        $set: {
          active_override: active,
          editadoEm: new Date(),
          editadoVia: 'painel',
        },
      },
    )
  if (res.matchedCount === 0) return false
  invalidateProntosCatalogCache()
  return true
}

/** Apaga de vez. Retorna false se o reference não existia. */
export async function deleteCatalogAdmin(reference: string): Promise<boolean> {
  const client = await getMongoClient()
  const res = await client
    .db(DB)
    .collection(COLLECTION)
    .deleteOne({ reference })
  invalidateProntosCatalogCache()
  return res.deletedCount > 0
}
