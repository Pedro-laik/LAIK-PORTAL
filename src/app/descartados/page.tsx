import type { Metadata } from 'next'
import { RequireAuth } from '@/presentation/components/RequireAuth/RequireAuth'
import DescartadosContent from './DescartadosContent'

export const metadata: Metadata = {
  title: 'Imóveis Descartados',
  description:
    'Veja os imóveis que você descartou. Recupere imóveis descartados a qualquer momento.',
  robots: {
    index: false,
    follow: false,
  },
}

export default function DescartadosPage() {
  return (
    <RequireAuth label="seus descartados">
      <DescartadosContent />
    </RequireAuth>
  )
}
