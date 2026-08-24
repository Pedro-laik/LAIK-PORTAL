import {
  type NeighborhoodInfo,
  computeNeighborhoodInfo,
} from '@/infra/gateways/neighborhoodPlaces'
import { MONGO_DB, getMongoClient } from '@/lib/mongodb'
import { NextRequest, NextResponse } from 'next/server'

/**
 * GET /api/neighborhood?bairro=Moema&city=São Paulo
 *
 * Retorna dados REAIS do bairro (Google Places): descrição factual, 4 destaques
 * e 5 categorias (restaurantes, hospitais, escolas, áreas verdes, mercados) com
 * contagem e nomes reais. Sem IA.
 *
 * Cache: coleção Mongo `ABY-SITE.bairros` por chave `bairro|city` (30 dias). Em
 * produção o site basicamente só LÊ o cache (pré-aquecido por
 * `/api/cron/refresh-bairros`). No miss, computa via Places e tenta gravar
 * (best-effort — não quebra se o usuário do Mongo for RO).
 *
 * ⚠️ Vencido NÃO é o mesmo que inexistente. Se o recálculo falhar (Places fora
 * do ar, chave sem permissão, rede), devolvemos o dado VENCIDO em vez de
 * { found: false }. Motivo, medido em 07/08/2026: os 34 bairros foram gravados
 * todos em 07/07 16:15, venceram juntos 30 dias depois e o Places estava
 * bloqueado na chave — o site inteiro caiu no texto genérico de uma vez. Nome de
 * hospital e de escola não muda em 30 dias; dado real velho é melhor que texto
 * vago. Só devolve { found: false } quando não existe NADA em cache.
 */

const DB = MONGO_DB
const COLLECTION = 'bairros'
const TTL_MS = 30 * 24 * 60 * 60 * 1000 // 30 dias

function cacheKey(bairro: string, city: string): string {
  return `${bairro.trim().toLowerCase()}|${city.trim().toLowerCase()}`
}

interface Cached {
  info: NeighborhoodInfo
  /** false = passou dos 30 dias; ainda serve como rede de segurança. */
  fresh: boolean
}

async function readCache(key: string): Promise<Cached | null> {
  try {
    const client = await getMongoClient()
    const doc = await client
      .db(DB)
      .collection(COLLECTION)
      .findOne<{ key: string; at: number; info: NeighborhoodInfo }>({ key })
    if (!doc?.info) return null
    return { info: doc.info, fresh: Date.now() - doc.at < TTL_MS }
  } catch {
    return null
  }
}

async function writeCache(key: string, info: NeighborhoodInfo): Promise<void> {
  try {
    const client = await getMongoClient()
    await client
      .db(DB)
      .collection(COLLECTION)
      .updateOne(
        { key },
        { $set: { key, at: Date.now(), info } },
        { upsert: true },
      )
  } catch {
    // Mongo read-only ou indisponível — segue sem persistir (recomputa no próximo).
  }
}

/**
 * @param sMaxAge segundos de cache no CDN. Dado vencido pede prazo curto: quando
 * o Places voltar, a próxima visita já revalida em vez de esperar um dia.
 */
function respond(info: NeighborhoodInfo, sMaxAge: number): NextResponse {
  return NextResponse.json(info, {
    headers: {
      'Cache-Control': `public, s-maxage=${sMaxAge}, stale-while-revalidate=604800`,
    },
  })
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const bairro = (searchParams.get('bairro') || '').trim()
  const city = (searchParams.get('city') || 'São Paulo').trim()

  if (!bairro) {
    return NextResponse.json({ found: false }, { status: 200 })
  }

  const key = cacheKey(bairro, city)

  const cached = await readCache(key)
  if (cached?.fresh) return respond(cached.info, 86400)

  const gkey = process.env.GOOGLE_MAPS_SERVER_KEY
  if (!gkey) {
    return cached
      ? respond(cached.info, 3600)
      : NextResponse.json({ found: false }, { status: 200 })
  }

  try {
    const info = await computeNeighborhoodInfo(
      bairro,
      city,
      gkey,
      new Date().toISOString(),
    )
    if (info.found) {
      await writeCache(key, info)
      return respond(info, 86400)
    }
    // Google não achou o bairro agora — se já tivemos dado dele, vale mais.
    return cached ? respond(cached.info, 3600) : respond(info, 86400)
  } catch (err) {
    // PERMISSION_DENIED (Places bloqueada na chave) ou erro de rede.
    console.error('[api/neighborhood]', (err as Error).message)
    return cached
      ? respond(cached.info, 3600)
      : NextResponse.json({ found: false }, { status: 200 })
  }
}
