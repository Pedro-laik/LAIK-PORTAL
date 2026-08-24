'use client'

import { type ReactNode, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import type { IAuth } from '@/domain/models'
import { AuthContext, defaultContextData } from './AuthContext'

interface IAuthContextProviderProps {
  children: ReactNode
}

export const AuthContextProviderNext = ({ children }: IAuthContextProviderProps) => {
  const [auth, setAuth] = useState<IAuth>(defaultContextData)
  const [isLoading, setIsLoading] = useState(true)
  const searchParams = useSearchParams()

  useEffect(() => {
    // Sites Abyara/Laik são PÚBLICOS (consumidor navegando imóveis) — não exigem
    // login. O gate `?auth=` era legado do portal Kenlo embarcado no CRM, e os
    // dados aqui passam pelo BFF (`/api/*`) com chave server-side, não por este
    // token. Mantemos a captura do token se ele vier na URL (uso autenticado
    // futuro), mas NÃO redirecionamos pra /unauthorized quando faltar — senão a
    // home fica inacessível no deploy público.
    const accessToken = searchParams.get('auth')

    if (accessToken) {
      setAuth({ accessToken })
    }

    setIsLoading(false)
  }, [searchParams])

  return (
    <AuthContext.Provider value={{ ...auth, isLoading }}>
      {children}
    </AuthContext.Provider>
  )
}
