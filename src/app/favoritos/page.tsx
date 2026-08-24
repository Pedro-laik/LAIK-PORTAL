import type { Metadata } from 'next'
import { RequireAuth } from '@/presentation/components/RequireAuth/RequireAuth'
import { FavoritesPage } from '@/presentation/pages/favorites/FavoritesPage'

export const metadata: Metadata = {
  title: 'Meus Favoritos',
  description:
    'Veja seus imóveis favoritos e listas salvas. Organize e compare os imóveis que mais te interessam.',
  robots: {
    index: false,
    follow: false,
  },
}

export default function FavoritosPage() {
  return (
    <RequireAuth label="seus favoritos">
      <FavoritesPage />
    </RequireAuth>
  )
}
