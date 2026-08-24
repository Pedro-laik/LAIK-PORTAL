import { makePropertyGateway } from '@/main/factories/infra/gateways'
import { NextResponse } from 'next/server'

/**
 * GET /api/bairros — bairros REAIS onde a carteira tem empreendimento, com a
 * contagem de cada um. Público (é o mesmo dado que a busca já mostra; não há
 * segredo nem PII aqui). O irmão autenticado `/api/painel/bairros` continua
 * existindo porque devolve também o selo do Google Places, que é de painel.
 *
 * POR QUE ESTE ENDPOINT EXISTE (pedido Abyara 04/08/2026 — Ygor): as listas de
 * bairro do site eram TRÊS listas fixas no código (hero da home, filtro da busca
 * e "Bairros populares"), que iam ficando defasadas — havia bairro no filtro sem
 * nenhum imóvel (Ipiranga, Mooca, Morumbi, Vila Olímpia) e bairro com imóvel fora
 * do filtro. Agora a fonte é o catálogo: sobe produto novo, o bairro aparece
 * sozinho e nada precisa ser editado à mão.
 *
 * Cache de 10 min em memória: cada chamada varre o catálogo inteiro no SDR
 * (~1.4k linhas) e a home + busca pedem isso em toda visita.
 */
const TTL = 10 * 60 * 1000

export interface BairroItem {
  /** Nome como aparece na planilha, já sem espaço sobrando. */
  nome: string
  /** Quantos empreendimentos o site mostra nesse bairro. */
  emps: number
  city: string
}

let cache: { at: number; items: BairroItem[] } | null = null

/** Chave de agrupamento: sem acento e minúscula — "Pompeia" e "Pompéia" são um. */
function key(nome: string): string {
  return nome
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

export async function GET() {
  if (cache && Date.now() - cache.at < TTL) {
    return NextResponse.json({ items: cache.items, total: cache.items.length })
  }

  try {
    const gateway = makePropertyGateway()
    const result = await gateway.searchProperties({
      filters: {},
      page: 1,
      perPage: 5000,
    })

    const byBairro = new Map<string, BairroItem>()
    for (const p of result.properties) {
      // A planilha traz nome com espaço sobrando ("Jardins ", "Indianópolis ").
      const nome = (p.neighborhood || '').trim()
      if (!nome) continue
      const k = key(nome)
      const cur = byBairro.get(k)
      if (cur) cur.emps += 1
      else byBairro.set(k, { nome, emps: 1, city: p.city || 'São Paulo' })
    }

    // Mais estoque primeiro; empate resolve em ordem alfabética (pt-BR).
    const items = [...byBairro.values()].sort(
      (a, b) => b.emps - a.emps || a.nome.localeCompare(b.nome, 'pt-BR'),
    )

    cache = { at: Date.now(), items }
    return NextResponse.json({ items, total: items.length })
  } catch {
    // Falha no SDR não pode zerar o filtro: devolve o último cache bom, se houver.
    const items = cache?.items ?? []
    return NextResponse.json({ items, total: items.length, stale: true })
  }
}
