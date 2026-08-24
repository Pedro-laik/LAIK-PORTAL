import { makePropertyGateway } from '@/main/factories/infra/gateways'
import { NextResponse } from 'next/server'

/**
 * GET /api/projetos — nomes REAIS dos empreendimentos da carteira, com o bairro
 * de cada um. Alimenta o filtro "Empreendimento" dentro de "Mais filtros"
 * (pedido Abyara 05/08/2026 — Ygor: "incluir nome dos projetos dentro de Mais
 * filtros").
 *
 * Mesmo desenho de `/api/bairros`, e pelo mesmo motivo: a lista sai do catálogo,
 * não de um array fixo no código. Empreendimento novo aparece sozinho e nenhum
 * arquivo precisa ser editado à mão quando a carteira muda.
 *
 * Público — é o mesmo dado que a busca já exibe; não há segredo nem PII.
 *
 * Cache de 10 min em memória: cada chamada varre o catálogo inteiro no SDR e a
 * home pede isso em toda visita.
 */
const TTL = 10 * 60 * 1000

export interface ProjetoItem {
  /** Nome como aparece na planilha, já sem espaço sobrando. */
  nome: string
  /** Bairro — desempata homônimo e ajuda quem não lembra o nome exato. */
  bairro: string
}

let cache: { at: number; items: ProjetoItem[] } | null = null

/** Chave de agrupamento: sem acento e minúscula (o mesmo nome vem grafado de formas diferentes). */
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

    // Uma entrada por empreendimento: o catálogo traz uma linha por tipologia,
    // então o mesmo nome aparece várias vezes.
    const porNome = new Map<string, ProjetoItem>()
    for (const p of result.properties) {
      const nome = (p.title || '').trim()
      if (!nome) continue
      const k = key(nome)
      if (!porNome.has(k)) {
        porNome.set(k, { nome, bairro: (p.neighborhood || '').trim() })
      }
    }

    const items = [...porNome.values()].sort((a, b) =>
      a.nome.localeCompare(b.nome, 'pt-BR'),
    )

    cache = { at: Date.now(), items }
    return NextResponse.json({ items, total: items.length })
  } catch {
    // Falha no SDR não pode zerar o filtro: devolve o último cache bom, se houver.
    const items = cache?.items ?? []
    return NextResponse.json({ items, total: items.length, stale: true })
  }
}
