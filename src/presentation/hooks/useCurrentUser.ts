'use client'

import { useMemo } from 'react'
import { useAuthContext } from '@/presentation/contexts/AuthContext'
import type { IUser } from '@/domain/models'

// Mock de usuário logado — em produção vem da API/token
const MOCK_LOGGED_USER: IUser = {
  id: 'user-1',
  name: 'Guilherme Souza',
  email: 'guilherme@kenlo.com.br',
  phone: '(11) 99999-0000',
  avatar: 'https://api.dicebear.com/9.x/adventurer/svg?seed=Guilherme',
}

/**
 * Hook para obter o usuário atual.
 * Se o usuário está autenticado (tem accessToken), retorna os dados do usuário.
 * Caso contrário retorna null.
 *
 * Em produção, decodificar o JWT ou buscar /api/me para obter os dados reais.
 */
export function useCurrentUser(): { user: IUser | null; isLoggedIn: boolean } {
  const { accessToken } = useAuthContext()

  const user = useMemo(() => {
    if (!accessToken) return null
    // TODO: Em produção, decodificar JWT ou fetch /api/me
    return MOCK_LOGGED_USER
  }, [accessToken])

  return { user, isLoggedIn: !!user }
}
