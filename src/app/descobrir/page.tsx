import { DiscoverPage } from '@/presentation/pages/discover/DiscoverPage'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Descobrir Imóveis - Recomendações Personalizadas',
  description:
    'Descubra imóveis recomendados para você. Navegue por sugestões personalizadas baseadas no seu perfil e preferências.',
  alternates: {
    canonical: '/descobrir',
  },
  openGraph: {
    title: 'Descobrir Imóveis | Abyara',
    description: 'Imóveis recomendados especialmente para o seu perfil.',
    url: '/descobrir',
  },
}

export default function DescobrirPage() {
  return <DiscoverPage />
}
