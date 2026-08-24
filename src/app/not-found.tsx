import type { Metadata } from 'next'
import { NotFoundPage as NotFound } from '@/presentation/pages/404/NotFound'

export const metadata: Metadata = {
  title: 'Página não encontrada',
  robots: {
    index: false,
    follow: false,
  },
}

export default function NotFoundPage() {
  return <NotFound />
}
