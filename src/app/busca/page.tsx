import { getTenantConfig } from '@/infra/config/tenant'
import { SearchResultsPage } from '@/presentation/pages/search/SearchResultsPage'
import type { Metadata } from 'next'

// Marca do tenant ativo. Os metadados citavam "Abyara" fixo, entao todo tenant
// anunciava a marca de outro (e o titulo saia "X | Abyara | <marca>", porque o
// layout ja aplica o template `%s | ${branding.name}`).
const { name: brand } = getTenantConfig().branding

export const metadata: Metadata = {
  title: 'Busca de Imóveis - Comprar e Alugar em São Paulo',
  description:
    'Busque imóveis para comprar ou alugar em São Paulo e região. Filtre por localização, preço, quartos, área e muito mais. Resultados atualizados diariamente.',
  alternates: {
    canonical: '/busca',
  },
  openGraph: {
    title: `Busca de Imóveis | ${brand}`,
    description:
      'Encontre apartamentos, casas e terrenos para comprar ou alugar com filtros avançados e busca inteligente.',
    url: '/busca',
  },
}

export default function BuscaPage() {
  return <SearchResultsPage />
}
