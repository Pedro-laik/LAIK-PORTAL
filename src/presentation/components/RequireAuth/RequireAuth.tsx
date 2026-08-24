'use client'

import { LockClosed24Regular } from '@fluentui/react-icons'
import Link from 'next/link'
import { useEffect, useState } from 'react'

// Mesma chave usada pelo PropertyActionsContext p/ persistir login.
const AUTH_KEY = 'mobi-logged-in'

interface RequireAuthProps {
  /** Ex.: "seus favoritos" — completa a frase "Entre para ver ...". */
  label: string
  children: React.ReactNode
}

/**
 * Gate de página logada. Favoritos, visitas e descartados NÃO devem abrir sem
 * login. Lemos o localStorage direto (não o contexto) pra não piscar o gate pra
 * quem está logado enquanto o provider hidrata. `loading` evita mismatch de SSR.
 */
export const RequireAuth = ({ label, children }: RequireAuthProps) => {
  const [state, setState] = useState<'loading' | 'in' | 'out'>('loading')

  useEffect(() => {
    setState(localStorage.getItem(AUTH_KEY) === 'true' ? 'in' : 'out')
  }, [])

  if (state === 'loading') return null
  if (state === 'in') return <>{children}</>

  return (
    <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-24 flex flex-col items-center justify-center gap-4 text-center min-h-[50vh]">
      <div className="w-20 h-20 rounded-full bg-[#f2f2f2] flex items-center justify-center">
        <LockClosed24Regular className="size-8 text-[#808080]" />
      </div>
      <h1 className="font-manrope text-xl font-bold text-[#1a1a1a]">
        Entre para ver {label}
      </h1>
      <p className="font-manrope text-sm text-[#808080] max-w-md">
        Faça login para acessar {label}. Use o botão de entrar no menu, no topo da
        página.
      </p>
      <Link
        href="/"
        className="px-6 py-3 rounded-full bg-[#298ee6] text-white font-manrope text-sm font-semibold hover:bg-[#2180d0] transition-colors no-underline"
      >
        Voltar para o início
      </Link>
    </div>
  )
}
