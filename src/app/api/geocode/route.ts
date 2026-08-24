import { NextRequest, NextResponse } from 'next/server'

/**
 * POST /api/geocode
 *
 * Geocodifica endereços (address -> lat/lng) via Google Geocoding API.
 * A GOOGLE_MAPS_SERVER_KEY nunca é exposta ao client — só usada aqui.
 *
 * Body:
 *   { items: { id: string; address: string }[] }
 *
 * Resposta:
 *   { coords: { [id]: { lat: number; lng: number } } }
 *   — itens que falham (ou sem address) são omitidos.
 *
 * Cache: in-memory module-level, keyed pelo address normalizado. Persiste
 * enquanto a instância do servidor estiver viva (não persiste entre deploys
 * nem entre múltiplas instâncias). Evita re-geocodar o mesmo endereço.
 */

type LatLng = { lat: number; lng: number }

// Cache module-level: address normalizado -> coord | null (null = já tentou e falhou)
const geocodeCache = new Map<string, LatLng | null>()

const GEOCODE_URL = 'https://maps.googleapis.com/maps/api/geocode/json'
const BATCH_SIZE = 5

function normalizeAddress(address: string): string {
  return address.trim().toLowerCase().replace(/\s+/g, ' ')
}

async function geocodeOne(
  address: string,
  key: string,
): Promise<LatLng | null> {
  const cacheKey = normalizeAddress(address)
  if (geocodeCache.has(cacheKey)) {
    return geocodeCache.get(cacheKey) ?? null
  }

  try {
    // `region` apenas PRIORIZA o pais; `components=country:BR` RESTRINGE.
    // Sem isso um logradouro sem cidade resolvia pra qualquer lugar.
    const url = `${GEOCODE_URL}?address=${encodeURIComponent(address)}&key=${key}&region=br&components=country:BR`
    const res = await fetch(url)
    if (!res.ok) {
      geocodeCache.set(cacheKey, null)
      return null
    }

    const data = (await res.json()) as {
      status?: string
      results?: { geometry?: { location?: LatLng } }[]
    }

    const loc = data.results?.[0]?.geometry?.location
    if (
      data.status === 'OK' &&
      loc &&
      typeof loc.lat === 'number' &&
      typeof loc.lng === 'number'
    ) {
      const coord: LatLng = { lat: loc.lat, lng: loc.lng }
      geocodeCache.set(cacheKey, coord)
      return coord
    }

    geocodeCache.set(cacheKey, null)
    return null
  } catch {
    // Erro de rede: não cacheia (pode ser transitório), só retorna null desta vez.
    return null
  }
}

export async function POST(request: NextRequest) {
  const key = process.env.GOOGLE_MAPS_SERVER_KEY
  if (!key) {
    // Sem key configurada — não quebra, só não geocodifica.
    return NextResponse.json({ coords: {} })
  }

  let items: { id: string; address: string }[] = []
  try {
    const body = await request.json()
    if (Array.isArray(body?.items)) {
      items = body.items.filter(
        (it: unknown): it is { id: string; address: string } =>
          typeof (it as { id?: unknown })?.id === 'string' &&
          typeof (it as { address?: unknown })?.address === 'string' &&
          (it as { address: string }).address.trim().length > 0,
      )
    }
  } catch {
    return NextResponse.json({ error: 'Body inválido' }, { status: 400 })
  }

  const coords: Record<string, LatLng> = {}

  // Processa em lotes pequenos (~5) para não estourar rate limit do Google.
  for (let i = 0; i < items.length; i += BATCH_SIZE) {
    const batch = items.slice(i, i + BATCH_SIZE)
    const results = await Promise.all(
      batch.map(async (item) => ({
        id: item.id,
        coord: await geocodeOne(item.address, key),
      })),
    )
    for (const { id, coord } of results) {
      if (coord) coords[id] = coord
    }
  }

  return NextResponse.json({ coords })
}
