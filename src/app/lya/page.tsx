import type { Metadata } from 'next'
import LyaContent from './LyaContent'

export const metadata: Metadata = {
  title: 'Lya - Assistente Virtual',
  description:
    'Converse com a Lya, sua assistente virtual de imóveis. Encontre o imóvel ideal com ajuda personalizada.',
  openGraph: {
    title: 'Lya - Assistente Virtual | MOBI Imobiliária',
    description:
      'Encontre o imóvel ideal com a assistente virtual Lya.',
  },
}

export default function LyaAssistantPage() {
  return <LyaContent />
}
