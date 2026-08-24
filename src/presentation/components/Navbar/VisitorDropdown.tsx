'use client'

import { useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import {
  CalendarLtr24Regular,
  Heart24Regular,
  Delete24Regular,
  News24Regular,
  Person24Filled,
} from '@fluentui/react-icons'
import { usePropertyActions } from '@/presentation/contexts/PropertyActionsContext'

interface VisitorDropdownProps {
  isOpen: boolean
  onClose: () => void
  onLoginClick: () => void
  onCreateAccountClick: () => void
}

export const VisitorDropdown = ({
  isOpen,
  onClose,
  onLoginClick,
  onCreateAccountClick,
}: VisitorDropdownProps) => {
  const dropdownRef = useRef<HTMLDivElement>(null)
  const router = useRouter()
  const { visitIds, favoriteIds, discardIds } = usePropertyActions()

  const menuItems = [
    { label: 'Minhas visitas', to: '/visitas', icon: CalendarLtr24Regular, count: visitIds.size },
    { label: 'Meus favoritos', to: '/favoritos', icon: Heart24Regular, count: favoriteIds.size },
    { label: 'Descartados', to: '/descartados', icon: Delete24Regular, count: discardIds.size },
  ]

  // Navigate first, then close. Closing after navigation avoids any race
  // where the dropdown unmounts the clicked element before the click resolves.
  const go = (to: string) => {
    router.push(to)
    onClose()
  }

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const el = dropdownRef.current
      // offsetParent === null → este dropdown está display:none (a cópia
      // desktop OU mobile escondida; as duas montam no DOM com o mesmo isOpen).
      // Sem este guard, o dropdown OCULTO tratava o clique no dropdown VISÍVEL
      // como "fora" e fechava tudo no mousedown — antes do click resolver →
      // "o menu fecha e nada acontece".
      if (!el || el.offsetParent === null) return
      if (!el.contains(e.target as Node)) onClose()
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <div
      ref={dropdownRef}
      className="absolute right-0 top-full mt-2 min-w-[280px] bg-white rounded-2xl shadow-xl border border-[#d8d8d8] py-4 z-50"
    >
      {/* Visitor header */}
      <div className="px-4 pb-4 border-b border-[#f2f2f2]">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-full bg-[#298ee6] flex items-center justify-center text-white">
            <Person24Filled className="w-6 h-6" />
          </div>
          <p className="font-semibold text-[#1a1a1a] font-manrope">
            Olá, Visitante
          </p>
        </div>

        {/* Login button */}
        <button
          type="button"
          onClick={() => {
            onLoginClick()
            onClose()
          }}
          className="w-full h-11 bg-[#298ee6] hover:bg-[#2180d0] text-white font-semibold font-manrope text-sm rounded-xl transition-colors mb-2"
        >
          Entrar
        </button>

        {/* Create account link */}
        <p className="text-sm text-[#808080] font-manrope text-center">
          Não tem conta?{' '}
          <button
            type="button"
            onClick={() => {
              onCreateAccountClick()
              onClose()
            }}
            className="text-[#298ee6] font-semibold hover:underline"
          >
            Criar conta
          </button>
        </p>
      </div>

      {/* Navigation items */}
      <div className="py-2">
        {menuItems.map((item) => (
          <button
            key={item.to}
            type="button"
            onClick={() => go(item.to)}
            className="w-full flex items-center gap-3 px-4 py-2.5 text-[#595959] hover:bg-[#f2f2f2] transition-colors text-left"
          >
            <item.icon className="w-5 h-5" />
            <span className="text-sm font-medium font-manrope">{item.label}</span>
            {item.count > 0 && (
              <span className="ml-auto min-w-[20px] h-[20px] flex items-center justify-center rounded-full bg-[#298ee6] text-white text-[10px] font-bold px-1">
                {item.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Divider + secondary items */}
      <div className="border-t border-[#f2f2f2] pt-2">
        {/* Seletor de idioma REMOVIDO em 09/08/2026 (pedido Ygor): era decorativo
            — o projeto não tem i18n, então clicar nele não fazia nada. */}

        {/* Fale conosco */}
        <button
          type="button"
          onClick={() => go('/contato')}
          className="w-full flex items-center gap-3 px-4 py-2.5 text-[#595959] hover:bg-[#f2f2f2] transition-colors text-left"
        >
          <News24Regular className="w-5 h-5" />
          <span className="text-sm font-medium font-manrope">Fale conosco</span>
        </button>
      </div>
    </div>
  )
}
