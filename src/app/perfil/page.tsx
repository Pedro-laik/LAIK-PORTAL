import type { Metadata } from 'next'
import { ProfilePage } from '@/presentation/pages/profile/ProfilePage'

export const metadata: Metadata = {
  title: 'Meu Perfil',
  description:
    'Gerencie seus dados pessoais, familia e renda, pontos de interesse e perfis de imoveis.',
  robots: {
    index: false,
    follow: false,
  },
}

export default function PerfilPage() {
  return <ProfilePage />
}
