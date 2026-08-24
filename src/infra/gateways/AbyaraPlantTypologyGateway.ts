import type { IPropertyTypology } from '@/domain/models'
import { MONGO_DB, getMongoClient } from '@/lib/mongodb'

const DB = MONGO_DB
const COLLECTION = 'plantas_tipologias'
const TTL = 10 * 60 * 1000

interface StoredPlantMapping {
  typologyKey?: unknown
  url?: unknown
  confidence?: unknown
  source?: unknown
}

interface StoredPropertyMappings {
  propertyId?: unknown
  mappings?: unknown
}

let cache: { at: number; data: Map<string, Map<string, string>> } | null = null

const normalizeLabel = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

const normalizedArea = (value: number): string =>
  Number.isFinite(value) ? value.toFixed(2) : '0.00'

export function typologyPlantKey(typology: IPropertyTypology): string {
  return [
    normalizedArea(typology.area),
    typology.bedrooms,
    typology.parking,
    normalizeLabel(typology.label),
  ].join('|')
}

const isPublicImageUrl = (value: unknown): value is string => {
  if (typeof value !== 'string' || value.length > 2000) return false
  if (value.startsWith('/') && !value.startsWith('//')) return true
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:'
  } catch {
    return false
  }
}

function sanitizeMappings(raw: unknown): Map<string, string> {
  const result = new Map<string, string>()
  if (!Array.isArray(raw)) return result

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue
    const mapping = item as StoredPlantMapping
    const confidence = mapping.confidence
    const source = mapping.source
    const approved = confidence === 'alta' || source === 'manual'
    if (
      approved &&
      typeof mapping.typologyKey === 'string' &&
      mapping.typologyKey &&
      isPublicImageUrl(mapping.url)
    ) {
      result.set(mapping.typologyKey, mapping.url)
    }
  }

  return result
}

async function loadMappings(): Promise<Map<string, Map<string, string>>> {
  if (cache && Date.now() - cache.at < TTL) return cache.data

  const client = await getMongoClient()
  const docs = await client
    .db(DB)
    .collection(COLLECTION)
    .find({}, { projection: { _id: 0, propertyId: 1, mappings: 1 } })
    .toArray()

  const data = new Map<string, Map<string, string>>()
  for (const raw of docs) {
    const doc = raw as StoredPropertyMappings
    if (typeof doc.propertyId !== 'string' || !doc.propertyId) continue
    const mappings = sanitizeMappings(doc.mappings)
    if (mappings.size > 0) data.set(doc.propertyId, mappings)
  }

  cache = { at: Date.now(), data }
  return data
}

export async function getTypologyPlantLinks(
  propertyId: string,
): Promise<Map<string, string>> {
  try {
    return (await loadMappings()).get(propertyId) ?? new Map<string, string>()
  } catch {
    return new Map<string, string>()
  }
}

export function invalidateTypologyPlantCache(): void {
  cache = null
}
