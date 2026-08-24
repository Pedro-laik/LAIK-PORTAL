'use client'

import { isAdminPhone } from '@/infra/config/admins'
import { useProfile } from '@/presentation/contexts/ProfileContext'
import { usePropertyActions } from '@/presentation/contexts/PropertyActionsContext'
import {
  Building24Regular,
  CalendarLtr24Regular,
  Delete24Regular,
  Heart24Regular,
  News24Regular,
  SignOut24Regular,
} from '@fluentui/react-icons'
import { useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'

interface ProfileDropdownProps {
  isOpen: boolean
  onClose: () => void
  userName: string
  userAvatar?: string
  onLogout: () => void
}

export const ProfileDropdown = ({
  isOpen,
  onClose,
  userName,
  userAvatar,
  onLogout,
}: ProfileDropdownProps) => {
  const dropdownRef = useRef<HTMLDivElement>(null)
  const router = useRouter()
  const { visitIds, favoriteIds, discardIds } = usePropertyActions()
  const { profilePercentage, userData } = useProfile()
  const isAdmin = isAdminPhone(userData.phone)

  // Navigate first, then close. Closing after navigation avoids any race
  // where the dropdown unmounts the clicked element before the click resolves.
  const go = (to: string) => {
    router.push(to)
    onClose()
  }

  const menuItems = [
    {
      label: 'Minhas visitas',
      to: '/visitas',
      icon: CalendarLtr24Regular,
      count: visitIds.size,
    },
    {
      label: 'Meus favoritos',
      to: '/favoritos',
      icon: Heart24Regular,
      count: favoriteIds.size,
    },
    {
      label: 'Descartados',
      to: '/descartados',
      icon: Delete24Regular,
      count: discardIds.size,
    },
  ]

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const el = dropdownRef.current
      // offsetParent === null → este dropdown está display:none (cópia
      // desktop/mobile escondida; as duas montam no DOM com o mesmo isOpen).
      // Sem o guard, o oculto fechava tudo no mousedown ao clicar no visível.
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
      {/* User info header — clickable, links to profile page */}
      <button
        type="button"
        onClick={() => go('/perfil')}
        className="block w-full text-left px-4 pb-4 border-b border-[#f2f2f2] hover:bg-[#fafafa] transition-colors"
      >
        <div className="flex items-center gap-3 mb-3">
          {userAvatar ? (
            <img
              src={userAvatar}
              alt={userName}
              className="w-12 h-12 rounded-full object-cover"
            />
          ) : (
            <div className="w-12 h-12 rounded-full bg-[#298ee6] flex items-center justify-center text-white font-semibold text-lg">
              {userName.charAt(0).toUpperCase()}
            </div>
          )}
          <div>
            <p className="font-semibold text-[#1a1a1a]">Ola, {userName}!</p>
            <p className="text-sm text-[#808080]">
              Perfil {profilePercentage}% completo
            </p>
          </div>
        </div>
        <div className="w-full h-1.5 bg-[#f2f2f2] rounded-full overflow-hidden">
          <div
            className="h-full bg-[#298ee6] rounded-full transition-all"
            style={{ width: `${profilePercentage}%` }}
          />
        </div>
      </button>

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
            <span className="text-sm font-medium">{item.label}</span>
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
        {/* Painel — só admin (whitelist). Cadastro de empreendimentos. */}
        {isAdmin && (
          <button
            type="button"
            onClick={() => go('/painel')}
            className="w-full flex items-center gap-3 px-4 py-2.5 text-[#595959] hover:bg-[#f2f2f2] transition-colors text-left"
          >
            <Building24Regular className="w-5 h-5" />
            <span className="text-sm font-medium">Painel</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => go('/contato')}
          className="w-full flex items-center gap-3 px-4 py-2.5 text-[#595959] hover:bg-[#f2f2f2] transition-colors text-left"
        >
          <News24Regular className="w-5 h-5" />
          <span className="text-sm font-medium">Fale conosco</span>
        </button>
        <button
          type="button"
          onClick={() => {
            onLogout()
            onClose()
          }}
          className="flex items-center gap-3 px-4 py-2.5 text-[#595959] hover:bg-[#f2f2f2] transition-colors w-full"
        >
          <SignOut24Regular className="w-5 h-5" />
          <span className="text-sm font-medium">Sair</span>
        </button>
      </div>
    </div>
  )
}
