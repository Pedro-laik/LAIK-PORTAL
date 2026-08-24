import { getTenantConfig } from '@/infra/config/tenant'
import { DiscoverPage } from '@/presentation/pages/discover/DiscoverPage'
import type { Metadata } from 'next'

// Marca do tenant ativo. Os metadados citavam "Abyara" fixo, entao todo tenant
// anunciava a marca de outro (e o titulo saia "X | Abyara | <marca>", porque o
// layout ja aplica o template `%s | ${branding.name}`).
const { name: brand } = getTenantConfig().branding

export const metadata: Metadata = {
  title: 'Descobrir Imóveis - Recomendações Personalizadas',
  description:
    'Descubra imóveis recomendados para você. Navegue por sugestões personalizadas baseadas no seu perfil e preferências.',
  alternates: {
    canonical: '/descobrir',
  },
  openGraph: {
    title: `Descobrir Imóveis | ${brand}`,
    description: 'Imóveis recomendados especialmente para o seu perfil.',
    url: '/descobrir',
  },
}

export default function DescobrirPage() {
  return <DiscoverPage />
}
