import type { Metadata } from 'next'
import { UnauthorizedPage as Unauthorized } from '@/presentation/pages/unauthorized/Unauthorized'

export const metadata: Metadata = {
  title: 'Acesso Não Autorizado',
  robots: { index: false, follow: false },
}

export default function UnauthorizedPage() {
  return <Unauthorized />
}
