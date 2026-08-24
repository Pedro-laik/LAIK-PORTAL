import type { Metadata } from 'next'
import { RequireAuth } from '@/presentation/components/RequireAuth/RequireAuth'
import VisitasContent from './VisitasContent'

export const metadata: Metadata = {
  title: 'Minhas Visitas',
  description:
    'Gerencie suas visitas agendadas. Veja próximas visitas, histórico e agende novas.',
  robots: {
    index: false,
    follow: false,
  },
}

export default function VisitasPage() {
  return (
    <RequireAuth label="suas visitas">
      <VisitasContent />
    </RequireAuth>
  )
}
