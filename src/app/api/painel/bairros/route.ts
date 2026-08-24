import { MONGO_DB, getMongoClient } from '@/lib/mongodb'
import { makePropertyGateway } from '@/main/factories/infra/gateways'
import { type NextRequest, NextResponse } from 'next/server'

/**
 * BFF do painel — lista os bairros REAIS onde há empreendimentos na carteira
 * (agregado do catálogo do SDR, mesmo dado que o site mostra) + marca quais já
 * têm dado do Google Places (cache `ABY-SITE.bairros`, usado pelo /api/neighborhood).
 *
 * Auth: `Authorization: Bearer <PAINEL_SENHA>` — igual /api/painel/empreendimentos.
 */
const DB = MONGO_DB
const BAIRROS_CACHE = 'bairros'

function checkAuth(request: NextRequest): NextResponse | null {
  const senha = process.env.PAINEL_SENHA
  if (!senha) {
    return NextResponse.json(
      { error: 'painel_nao_configurado' },
      { status: 503 },
    )
  }
  if (request.headers.get('authorization') !== `Bearer ${senha}`) {
    return NextResponse.json({ error: 'senha_incorreta' }, { status: 401 })
  }
  return null
}

/** Mesma chave do /api/neighborhood: `${bairro}|${city}` normalizado. */
function cacheKey(bairro: string, city: string): string {
  return `${bairro.trim().toLowerCase()}|${city.trim().toLowerCase()}`
}

export async function GET(request: NextRequest) {
  const denied = checkAuth(request)
  if (denied) return denied

  try {
    // Catálogo real (só carteira Abyara — o gateway já filtra a coluna M).
    const gateway = makePropertyGateway()
    const result = await gateway.searchProperties({
      filters: {},
      page: 1,
      perPage: 5000,
    })

    // Agrupa por bairro; conta empreendimentos (já vem dedup por empreendimento).
    const byBairro = new Map<
      string,
      { nome: string; city: string; emps: number }
    >()
    for (const p of result.properties) {
      const nome = (p.neighborhood || '').trim()
      if (!nome) continue
      const key = nome.toLowerCase()
      const cur = byBairro.get(key)
      if (cur) cur.emps += 1
      else byBairro.set(key, { nome, city: p.city || 'São Paulo', emps: 1 })
    }

    // Quais bairros já têm dado do Google (cache pré-aquecido). Best-effort:
    // se o Mongo falhar, devolve os bairros sem o selo (não quebra o painel).
    let googleKeys = new Set<string>()
    try {
      const client = await getMongoClient()
      const cacheDocs = await client
        .db(DB)
        .collection(BAIRROS_CACHE)
        .find({}, { projection: { _id: 0, key: 1 } })
        .toArray()
      googleKeys = new Set(
        cacheDocs
          .map((d) => (typeof d.key === 'string' ? d.key : ''))
          .filter(Boolean),
      )
    } catch {
      // segue sem o selo do Google
    }

    const items = [...byBairro.values()]
      .map((b) => ({
        nome: b.nome,
        emps: b.emps,
        google: googleKeys.has(cacheKey(b.nome, b.city)),
      }))
      .sort((a, b) => b.emps - a.emps || a.nome.localeCompare(b.nome))

    return NextResponse.json({ items, total: items.length })
  } catch {
    return NextResponse.json({ error: 'indisponivel' }, { status: 502 })
  }
}
