import { computeNeighborhoodInfo } from '@/infra/gateways/neighborhoodPlaces'
import { MONGO_DB, getMongoClient } from '@/lib/mongodb'
import { makePropertyGateway } from '@/main/factories/infra/gateways'
import { type NextRequest, NextResponse } from 'next/server'

/**
 * Renovação ROTATIVA do cache de bairros (`ABY-SITE.bairros`), disparada por
 * Cloud Scheduler 1x por dia. Cada execução renova só os N mais velhos.
 *
 * POR QUE EXISTE (incidente de 07/08/2026): os 34 bairros tinham sido gravados
 * numa tacada só em 07/07 16:15. O TTL é de 30 dias, então venceram todos no
 * mesmo minuto — e como a Places API estava bloqueada na chave, o site inteiro
 * caiu no texto genérico de uma vez, em todas as fichas. Renovar aos poucos
 * espalha as datas de validade: nunca mais vence tudo junto, e uma falha do
 * Google atinge só o punhado do dia (que ainda cai no dado anterior, porque
 * `/api/neighborhood` passou a servir vencido em vez de genérico).
 *
 * Ordem de prioridade: bairro do catálogo que nunca foi computado primeiro,
 * depois os de gravação mais antiga. A lista de bairros sai do catálogo real
 * (mesma fonte do `/api/bairros`), então empreendimento em bairro novo entra
 * sozinho, sem editar nada.
 *
 * Auth: header `Authorization: Bearer <CRON_SECRET>` (mesmo padrão do
 * `/api/cron/sync-prontos`).
 *
 * Uso manual: `curl -X POST -H "Authorization: Bearer $CRON_SECRET" \
 *   ".../api/cron/refresh-bairros?limit=40"` recomputa a base toda de uma vez —
 * útil pra re-aquecer depois de uma parada, mas o dia a dia é o rotativo.
 */
export const maxDuration = 300

const DB = MONGO_DB
const COLLECTION = 'bairros'
/** Quantos renovar por execução. 34 bairros ÷ 5/dia = base inteira a cada ~7 dias. */
const DEFAULT_LIMIT = 5
const MAX_LIMIT = 60

interface CacheDoc {
  key: string
  at: number
}

function cacheKey(bairro: string, city: string): string {
  return `${bairro.trim().toLowerCase()}|${city.trim().toLowerCase()}`
}

function checkAuth(request: NextRequest): NextResponse | null {
  const secret = process.env.CRON_SECRET
  if (!secret) {
    return NextResponse.json({ error: 'cron_nao_configurado' }, { status: 503 })
  }
  if (request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'nao_autorizado' }, { status: 401 })
  }
  return null
}

/** Bairros com empreendimento no catálogo — a mesma fonte que o site já usa. */
async function bairrosDoCatalogo(): Promise<{ nome: string; city: string }[]> {
  const gateway = makePropertyGateway()
  const result = await gateway.searchProperties({
    filters: {},
    page: 1,
    perPage: 5000,
  })

  const porChave = new Map<string, { nome: string; city: string }>()
  for (const p of result.properties) {
    // A planilha traz nome com espaço sobrando ("Jardins ", "Indianópolis ").
    const nome = (p.neighborhood || '').trim()
    if (!nome) continue
    const city = (p.city || 'São Paulo').trim()
    const k = cacheKey(nome, city)
    if (!porChave.has(k)) porChave.set(k, { nome, city })
  }
  return [...porChave.values()]
}

async function handle(request: NextRequest): Promise<NextResponse> {
  const negado = checkAuth(request)
  if (negado) return negado

  const gkey = process.env.GOOGLE_MAPS_SERVER_KEY
  if (!gkey) {
    return NextResponse.json({ error: 'sem_google_maps_key' }, { status: 503 })
  }

  const pedido = Number(
    new URL(request.url).searchParams.get('limit') || DEFAULT_LIMIT,
  )
  const limit = Math.min(
    Math.max(Number.isFinite(pedido) ? pedido : DEFAULT_LIMIT, 1),
    MAX_LIMIT,
  )

  const client = await getMongoClient()
  const col = client.db(DB).collection(COLLECTION)

  const bairros = await bairrosDoCatalogo()
  const gravadoEm = new Map<string, number>()
  for (const doc of await col
    .find<CacheDoc>({}, { projection: { key: 1, at: 1 } })
    .toArray()) {
    gravadoEm.set(doc.key, doc.at)
  }

  // Nunca computado (at = 0) vem antes de tudo; depois, do mais velho pro mais novo.
  const fila = bairros
    .map((b) => ({ ...b, at: gravadoEm.get(cacheKey(b.nome, b.city)) ?? 0 }))
    .sort((a, b) => a.at - b.at)
    .slice(0, limit)

  const agora = new Date().toISOString()
  const renovados: string[] = []
  const falhas: { bairro: string; erro: string }[] = []

  // Em série de propósito: são ~7 chamadas ao Google por bairro e não há pressa
  // num job diário — melhor não estourar cota nem competir com o tráfego real.
  for (const b of fila) {
    try {
      const info = await computeNeighborhoodInfo(b.nome, b.city, gkey, agora)
      if (!info.found) {
        falhas.push({ bairro: b.nome, erro: 'nao_encontrado_no_google' })
        continue
      }
      await col.updateOne(
        { key: cacheKey(b.nome, b.city) },
        { $set: { key: cacheKey(b.nome, b.city), at: Date.now(), info } },
        { upsert: true },
      )
      renovados.push(b.nome)
    } catch (err) {
      falhas.push({ bairro: b.nome, erro: (err as Error).message })
    }
  }

  if (falhas.length) {
    console.error('[cron/refresh-bairros] falhas', JSON.stringify(falhas))
  }

  return NextResponse.json({
    ok: falhas.length === 0,
    bairrosNoCatalogo: bairros.length,
    emCache: gravadoEm.size,
    tentados: fila.length,
    renovados,
    falhas,
  })
}

export async function POST(request: NextRequest) {
  return handle(request)
}

// O Cloud Scheduler dispara GET por padrão; aceitar os dois evita configuração errada.
export async function GET(request: NextRequest) {
  return handle(request)
}
