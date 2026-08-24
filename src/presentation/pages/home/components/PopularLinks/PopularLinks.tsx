'use client'

import Link from 'next/link'
import { useState } from 'react'
import { siteSections } from '@/infra/config/siteSections'
import { useNeighborhoods } from '@/presentation/hooks/useNeighborhoods'

// Linhas de empreendimentos recorrentes na planilha Abyara — cada uma casa por
// título no filtro de busca (?query=). Substituiu nomes fictícios da Lapa.
const CONDOMINIUMS = [
  'Nurban',
  'Mundo Apto',
  'Plano',
  'My One',
  'Elev Park',
  'Bem Viver',
]

// Bairros: vêm do catálogo real (useNeighborhoods) dentro do componente.
// Antes eram 48 nomes fixos aqui, e a maioria não tinha imóvel nenhum na
// carteira (Ipiranga, Mooca, Morumbi, Vila Olímpia, Santana, Tatuapé, Lapa,
// Jabaquara...) — o link levava a uma busca vazia.

// Apenas cidades com imóveis reais na planilha Abyara (derivadas de `zona`:
// São Paulo = padrão; Santo André = zona "ABC"). Não há estoque fora dessas.
const CITIES = [
  'São Paulo', 'Santo André',
]

/** Itens por página na grade paginada (4 colunas × 4 linhas). */
const PAGE_SIZE = 16

/** Quantos números de página aparecem de uma vez. */
const MAX_PAGINAS_VISIVEIS = 5

/**
 * Janela de páginas em volta da atual, com no máximo MAX_PAGINAS_VISIVEIS
 * números. Ex.: 12 páginas, na 7ª → mostra 5,6,7,8,9. Nas pontas encosta e não
 * "sobra" (na 1ª → 1..5; na última → as 5 finais).
 */
function janelaDePaginas(atual: number, total: number): number[] {
  const n = Math.min(MAX_PAGINAS_VISIVEIS, total)
  let inicio = atual - Math.floor(n / 2)
  if (inicio < 0) inicio = 0
  if (inicio + n > total) inicio = total - n
  return Array.from({ length: n }, (_, i) => inicio + i)
}

interface LinkGridProps {
  title: string
  items: string[]
  makeHref: (item: string) => string
  /** Pagina a lista (16/página) com controles Anterior/1..N/Próximo. */
  paginated?: boolean
}

const LinkGrid = ({ title, items, makeHref, paginated = false }: LinkGridProps) => {
  const [page, setPage] = useState(0)
  const totalPages = paginated ? Math.ceil(items.length / PAGE_SIZE) : 1
  const visibleItems =
    paginated && totalPages > 1
      ? items.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE)
      : items

  return (
    <div className="py-10 border-b border-gray-100 last:border-0">
      <h3 className="text-center font-bold text-2xl leading-8 tracking-[-0.8px] text-[#1a1a1a] font-manrope mb-8">
        {title}
      </h3>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-x-8 gap-y-4">
        {visibleItems.map((item) => (
          <Link
            key={item}
            href={makeHref(item)}
            prefetch={false}
            className="text-left text-sm text-gray-600 hover:text-blue-600 hover:underline transition-colors"
          >
            {item}
          </Link>
        ))}
      </div>

      {/* Paginação — só quando há mais de uma página */}
      {paginated && totalPages > 1 && (
        <div className="flex items-center justify-center gap-1.5 mt-8">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={page === 0}
            className="px-4 h-9 rounded-full border border-[#d8d8d8] text-sm font-medium text-[#595959] hover:border-[#298ee6] hover:text-[#298ee6] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            Anterior
          </button>
          {/* No máximo 5 números — com 10+ páginas a fileira estourava a largura
              no mobile (pedido Ygor 09/08/2026: "pode colocar de 1 a 5 e para
              mais páginas clicar em próximo"). A janela acompanha a página atual,
              então dá pra chegar em qualquer página avançando. */}
          {janelaDePaginas(page, totalPages).map((i) => (
            <button
              key={i}
              type="button"
              onClick={() => setPage(i)}
              className={`w-9 h-9 rounded-full text-sm font-medium transition-colors ${
                page === i
                  ? 'bg-[#298ee6] text-white'
                  : 'text-[#595959] hover:bg-[#f2f2f2]'
              }`}
            >
              {i + 1}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            disabled={page === totalPages - 1}
            className="px-4 h-9 rounded-full border border-[#d8d8d8] text-sm font-medium text-[#595959] hover:border-[#298ee6] hover:text-[#298ee6] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            Próximo
          </button>
        </div>
      )}
    </div>
  )
}

// Categorias renderizáveis, na ordem de exibição. Cada uma carrega seus
// dados default (hoje hardcoded), o título (via config) e se usa paginação.
type Category = 'condominios' | 'bairros' | 'cidades'

const makeHrefByCategory: Record<Category, (item: string) => string> = {
  bairros: (item) => `/busca?neighborhood=${encodeURIComponent(item)}`,
  cidades: (item) => `/busca?city=${encodeURIComponent(item)}`,
  condominios: (item) => `/busca?query=${encodeURIComponent(item)}`,
}

export const PopularLinks = () => {
  const { popularLinks } = siteSections
  const { neighborhoods: NEIGHBORHOODS } = useNeighborhoods()

  if (!popularLinks.enabled) return null

  const { show, titles } = popularLinks

  const sections: {
    key: Category
    items: string[]
    title: string
    paginated?: boolean
  }[] = [
    { key: 'condominios', items: CONDOMINIUMS, title: titles.condominios },
    { key: 'bairros', items: NEIGHBORHOODS, title: titles.bairros, paginated: true },
    { key: 'cidades', items: CITIES, title: titles.cidades },
  ]

  const visible = sections.filter((section) => {
    // 'all' mostra todas; senão, apenas a categoria escolhida.
    if (show !== 'all' && show !== section.key) return false
    // Fallback limpo: lista vazia => subseção não renderiza.
    return section.items.length > 0
  })

  // Seção inteira vazia (sem dados ou show aponta p/ categoria vazia) => nada.
  if (visible.length === 0) return null

  return (
    <section className="bg-white max-w-[2000px] mx-auto px-4 sm:px-6 lg:px-8">
      {visible.map((section) => (
        <LinkGrid
          key={section.key}
          title={section.title}
          items={section.items}
          makeHref={makeHrefByCategory[section.key]}
          paginated={section.paginated}
        />
      ))}
    </section>
  )
}
