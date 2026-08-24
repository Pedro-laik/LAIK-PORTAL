import type { IProperty } from '@/domain/models'
import { slugifyName } from '@/infra/converters/AbyaraPropertyConverter'
import { MONGO_DB, getMongoClient } from '@/lib/mongodb'

/**
 * Empreendimentos criados DIRETO no painel (coleção `ABY-SITE.empreendimentos_site`)
 * — a carteira do site além dos que vêm da planilha/SDR. O site MESCLA estes ao
 * catálogo do SDR de forma ADITIVA: coleção vazia → catálogo idêntico ao de hoje.
 *
 * Fonte única do que o painel grava e do que o site lê (mapeado pra IProperty).
 */
const DB = MONGO_DB
const COLLECTION = 'empreendimentos_site'
const TTL = 60 * 1000 // 1 min (edição no painel reflete rápido)

export interface SiteEmp {
  id: string
  nome: string
  bairro: string
  cidade: string
  /** '', 'ABC' ou 'Rio de Janeiro' — usado pra badge e roteamento de lead. */
  zona: string
  incorporador: string
  endereco: string
  tipo: string
  quartos: string
  area: string
  vagas: string
  preco: string
  entrega: string
  descricao: string
  caracteristicas: string[]
  caracteristicasImovel: string[]
  fotos: string[]
  criadoEm: string
}

function parseFirstNumber(value?: string): number {
  if (!value) return 0
  const m = String(value).match(/\d+([.,]\d+)?/)
  return m ? Number(m[0].replace(',', '.')) : 0
}

function stateFromCidade(cidade: string): string {
  return cidade.trim().toLowerCase() === 'rio de janeiro' ? 'RJ' : 'SP'
}

/** Mapeia o doc do painel pro IProperty que o site consome. */
export function siteEmpToProperty(e: SiteEmp): IProperty {
  const badges: string[] = []
  if (e.entrega) badges.push(e.entrega)
  if (e.zona) badges.push(e.zona)
  const tipo = (e.tipo || '').toLowerCase()
  const type = (
    [
      'casa',
      'apartamento',
      'cobertura',
      'terreno',
      'comercial',
      'rural',
    ].includes(tipo)
      ? tipo
      : 'apartamento'
  ) as IProperty['type']

  return {
    id: e.id,
    code: e.id,
    title: e.nome,
    location: [e.bairro, e.cidade].filter(Boolean).join(', '),
    address: e.endereco || '',
    neighborhood: e.bairro || '',
    city: e.cidade || 'São Paulo',
    state: stateFromCidade(e.cidade || ''),
    image: e.fotos?.[0] || '',
    images: Array.isArray(e.fotos) ? e.fotos : [],
    area: parseFirstNumber(e.area),
    bedrooms: parseFirstNumber(e.quartos),
    bathrooms: 0,
    parking: parseFirstNumber(e.vagas),
    salePrice: e.preco || '',
    rentPrice: '',
    badges,
    type,
    purpose: ['comprar'],
    description: e.descricao || '',
    typologyCount: 1,
    entrega: e.entrega || '',
    amenities: Array.isArray(e.caracteristicas) ? e.caracteristicas : [],
    unitFeatures: Array.isArray(e.caracteristicasImovel)
      ? e.caracteristicasImovel
      : [],
    agentId: '',
    createdAt: e.criadoEm || '',
  }
}

let cache: { at: number; docs: SiteEmp[] } | null = null

function asStrings(v: unknown): string[] {
  return Array.isArray(v)
    ? v.filter((x): x is string => typeof x === 'string')
    : []
}

function normalize(d: Record<string, unknown>): SiteEmp {
  const nome = String(d.nome ?? '')
  return {
    id: typeof d.id === 'string' && d.id ? d.id : slugifyName(nome),
    nome,
    bairro: String(d.bairro ?? ''),
    cidade: String(d.cidade ?? 'São Paulo'),
    zona: String(d.zona ?? ''),
    incorporador: String(d.incorporador ?? ''),
    endereco: String(d.endereco ?? ''),
    tipo: String(d.tipo ?? 'Apartamento'),
    quartos: String(d.quartos ?? ''),
    area: String(d.area ?? ''),
    vagas: String(d.vagas ?? ''),
    preco: String(d.preco ?? ''),
    entrega: String(d.entrega ?? ''),
    descricao: String(d.descricao ?? ''),
    caracteristicas: asStrings(d.caracteristicas),
    caracteristicasImovel: asStrings(d.caracteristicasImovel),
    fotos: asStrings(d.fotos),
    criadoEm: String(d.criadoEm ?? ''),
  }
}

async function loadDocs(): Promise<SiteEmp[]> {
  if (cache && Date.now() - cache.at < TTL) return cache.docs
  try {
    const client = await getMongoClient()
    const raw = await client
      .db(DB)
      .collection(COLLECTION)
      .find({}, { projection: { _id: 0 } })
      .toArray()
    const docs = raw
      .map((d) => normalize(d as Record<string, unknown>))
      .filter((e) => e.nome)
    cache = { at: Date.now(), docs }
    return docs
  } catch {
    return cache?.docs ?? []
  }
}

/** Todos os empreendimentos só-site como IProperty (pro merge no catálogo). Fail-open []. */
export async function getSiteOnlyProperties(): Promise<IProperty[]> {
  return (await loadDocs()).map(siteEmpToProperty)
}

/** Um empreendimento só-site por id (pra página de detalhe). */
export async function getSiteEmpProperty(
  id: string,
): Promise<IProperty | null> {
  const hit = (await loadDocs()).find((e) => e.id === id)
  return hit ? siteEmpToProperty(hit) : null
}

/** Lista crua pro painel. */
export async function listSiteEmps(): Promise<SiteEmp[]> {
  return loadDocs()
}

/** Cria (ou sobrescreve por id) um empreendimento só-site. Invalida o cache. */
export async function createSiteEmp(
  input: Partial<SiteEmp> & { nome: string },
): Promise<SiteEmp> {
  const emp = normalize({
    ...input,
    id: input.id || slugifyName(input.nome),
    criadoEm: input.criadoEm || new Date().toISOString(),
  })
  const client = await getMongoClient()
  await client
    .db(DB)
    .collection(COLLECTION)
    .updateOne(
      { id: emp.id },
      { $set: { ...emp, criadoVia: 'painel' } },
      { upsert: true },
    )
  cache = null
  return emp
}

/** Atualiza um empreendimento só-site existente (o `id`/slug nunca muda, mesmo
 *  se o nome for editado — evita quebrar destaque/link já publicados). Null se
 *  o id não existir. */
export async function updateSiteEmp(
  id: string,
  input: Partial<SiteEmp> & { nome: string },
): Promise<SiteEmp | null> {
  const client = await getMongoClient()
  const collection = client.db(DB).collection(COLLECTION)
  const existing = await collection.findOne({ id })
  if (!existing) return null

  const emp = normalize({ ...existing, ...input, id })
  await collection.updateOne(
    { id },
    { $set: { ...emp, editadoEm: new Date().toISOString() } },
  )
  cache = null
  return emp
}

/** Apaga um empreendimento só-site. Retorna false se o id não existia. */
export async function deleteSiteEmp(id: string): Promise<boolean> {
  const client = await getMongoClient()
  const result = await client.db(DB).collection(COLLECTION).deleteOne({ id })
  cache = null
  return result.deletedCount > 0
}
