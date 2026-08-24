import { SearchResultsPage } from '@/presentation/pages/search/SearchResultsPage'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Busca de Imóveis - Comprar e Alugar em São Paulo',
  description:
    'Busque imóveis para comprar ou alugar em São Paulo e região. Filtre por localização, preço, quartos, área e muito mais. Resultados atualizados diariamente.',
  alternates: {
    canonical: '/busca',
  },
  openGraph: {
    title: 'Busca de Imóveis | Abyara',
    description:
      'Encontre apartamentos, casas e terrenos para comprar ou alugar com filtros avançados e busca inteligente.',
    url: '/busca',
  },
}

export default function BuscaPage() {
  return <SearchResultsPage />
}
