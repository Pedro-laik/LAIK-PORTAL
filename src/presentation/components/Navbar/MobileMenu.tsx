'use client'

import { isAdminPhone } from '@/infra/config/admins'
import { getTenantConfig } from '@/infra/config/tenant'
import { useProfile } from '@/presentation/contexts/ProfileContext'
import { usePropertyActions } from '@/presentation/contexts/PropertyActionsContext'
import { useTheme } from '@/presentation/contexts/ThemeContext'
import {
  Building20Regular,
  CalendarLtr20Regular,
  Chat20Regular,
  Delete20Regular,
  Dismiss24Regular,
  Heart20Regular,
  Person20Filled,
  Trophy20Regular,
  WeatherMoon20Regular,
  WeatherSunny20Regular,
} from '@fluentui/react-icons'
import { useRouter } from 'next/navigation'
import { Logo } from '../Logo/Logo'

interface MobileMenuProps {
  isOpen: boolean
  onClose: () => void
  isLoggedIn: boolean
  userName?: string
  userAvatar?: string
  onLogout: () => void
  onLoginClick: () => void
  onCreateAccountClick?: () => void
}

/** Formata o telefone salvo ("11945959241") como "+55 (11) 94595-9241". */
function formatPhone(raw?: string): string {
  const d = (raw || '').replace(/\D/g, '')
  if (d.length === 11)
    return `+55 (${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
  if (d.length === 10)
    return `+55 (${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return raw || ''
}

export const MobileMenu = ({
  isOpen,
  onClose,
  isLoggedIn,
  userName,
  userAvatar,
  onLogout,
  onLoginClick,
  onCreateAccountClick,
}: MobileMenuProps) => {
  const router = useRouter()
  const { isDark, toggleTheme } = useTheme()
  const { visitIds, favoriteIds, discardIds } = usePropertyActions()
  const { profilePercentage, userData } = useProfile()

  const phone = formatPhone(userData.phone)
  const isAdmin = isAdminPhone(userData.phone)
  const temPaginaAniversario = getTenantConfig().institutional.anniversaryPage

  const accountItems = [
    {
      label: 'Minhas visitas',
      to: '/visitas',
      icon: CalendarLtr20Regular,
      count: visitIds.size,
    },
    {
      label: 'Meus favoritos',
      to: '/favoritos',
      icon: Heart20Regular,
      count: favoriteIds.size,
    },
    {
      label: 'Descartados',
      to: '/descartados',
      icon: Delete20Regular,
      count: discardIds.size,
    },
  ]

  const go = (to: string) => {
    router.push(to)
    onClose()
  }

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-black/20 backdrop-blur-sm z-50 transition-opacity duration-300 ${
          isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
      />

      {/* Card flutuante (pedido Abyara: não colado na borda; flutua com margem,
          cantos arredondados e sombra, altura só do conteúdo). */}
      <div
        className={`fixed top-3 right-3 z-50 w-[calc(100%-24px)] max-w-[340px] max-h-[calc(100dvh-24px)] bg-white rounded-3xl flex flex-col transition-all duration-300 ease-out shadow-[0_12px_48px_rgba(0,0,0,0.22)] overflow-hidden origin-top-right ${
          isOpen
            ? 'translate-x-0 scale-100 opacity-100'
            : 'translate-x-[110%] scale-95 opacity-0 pointer-events-none'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 h-16 flex-shrink-0">
          <Logo variant="dark" size="sm" />
          <button
            type="button"
            onClick={onClose}
            className="text-[#1a1a1a] p-2 rounded-full hover:bg-[#f2f2f2] transition-colors"
            aria-label="Fechar menu"
          >
            <Dismiss24Regular />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto">
          {/* Perfil (logado) ou visitante — segue o protótipo */}
          {isLoggedIn ? (
            <button
              type="button"
              onClick={() => go('/perfil')}
              className="block w-full text-left px-5 pb-4 border-b border-[#f2f2f2] hover:bg-[#fafafa] transition-colors"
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
                    {userName?.charAt(0).toUpperCase() ?? 'U'}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="font-semibold text-[#1a1a1a] font-manrope truncate">
                    Olá, {userName}!
                  </p>
                  {phone && (
                    <p className="text-sm text-[#808080] font-manrope">
                      {phone}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1 h-1.5 bg-[#f2f2f2] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#298ee6] rounded-full transition-all"
                    style={{ width: `${profilePercentage}%` }}
                  />
                </div>
                <span className="text-xs font-semibold text-[#298ee6] font-manrope whitespace-nowrap">
                  {profilePercentage}% · Completar perfil
                </span>
              </div>
            </button>
          ) : (
            <div className="px-5 pb-4 border-b border-[#f2f2f2]">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-full bg-[#298ee6] flex items-center justify-center text-white">
                  <Person20Filled className="w-6 h-6" />
                </div>
                <p className="font-semibold text-[#1a1a1a] font-manrope">
                  Olá, Visitante
                </p>
              </div>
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
              {onCreateAccountClick && (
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
              )}
            </div>
          )}

          {/* Itens de conta (visitas / favoritos / descartados) */}
          <nav className="px-3 py-3 space-y-0.5 border-b border-[#f2f2f2]">
            {accountItems.map((item) => (
              <button
                key={item.to}
                type="button"
                onClick={() => go(item.to)}
                className="w-full flex items-center gap-3 px-4 py-3 text-[#1a1a1a] text-[15px] font-medium font-manrope rounded-xl hover:bg-[#f2f2f2] transition-colors text-left"
              >
                <item.icon className="w-5 h-5 text-[#595959]" />
                {item.label}
                {item.count > 0 && (
                  <span className="ml-auto min-w-[20px] h-[20px] flex items-center justify-center rounded-full bg-[#298ee6] text-white text-[10px] font-bold px-1">
                    {item.count}
                  </span>
                )}
              </button>
            ))}
          </nav>

          {/* Secundários — 30 anos + Painel (só admin) + Fale conosco.
              REMOVIDOS em 09/08/2026 (pedido Ygor): o seletor de idioma não
              fazia nada (era um botão decorativo, sem i18n no projeto) e o "Blog"
              apontava pra uma página que não existe. Prometer função que não
              existe é pior que não ter. No lugar entrou Fale conosco, que faltava
              no menu apesar de a página existir. */}
          <nav className="px-3 py-3 space-y-0.5">
            {/* "30 anos" é institucional do CLIENTE (institutional.anniversaryPage).
                Sem este gate o portal white-label mostrava no menu um link pra
                uma rota que ele mesmo devolve 404. */}
            {temPaginaAniversario && (
              <button
                type="button"
                onClick={() => go('/30-anos')}
                className="w-full flex items-center gap-3 px-4 py-3 text-[#1a1a1a] text-[15px] font-medium font-manrope rounded-xl hover:bg-[#f2f2f2] transition-colors text-left"
              >
                <Trophy20Regular className="w-5 h-5 text-[#595959]" />
                30 anos
              </button>
            )}
            {isAdmin && (
              <button
                type="button"
                onClick={() => go('/painel')}
                className="w-full flex items-center gap-3 px-4 py-3 text-[#1a1a1a] text-[15px] font-medium font-manrope rounded-xl hover:bg-[#f2f2f2] transition-colors text-left"
              >
                <Building20Regular className="w-5 h-5 text-[#595959]" />
                Painel
              </button>
            )}
            <button
              type="button"
              onClick={() => go('/contato')}
              className="w-full flex items-center gap-3 px-4 py-3 text-[#1a1a1a] text-[15px] font-medium font-manrope rounded-xl hover:bg-[#f2f2f2] transition-colors text-left"
            >
              <Chat20Regular className="w-5 h-5 text-[#595959]" />
              Fale conosco
            </button>
            {/* Claro/escuro veio do header mobile pra cá (pedido Pedro 17/08) —
                liberou a barra pro Descobrir. Não fecha o menu: o usuário vê o
                tema trocar na hora. */}
            <button
              type="button"
              onClick={toggleTheme}
              className="w-full flex items-center gap-3 px-4 py-3 text-[#1a1a1a] text-[15px] font-medium font-manrope rounded-xl hover:bg-[#f2f2f2] transition-colors text-left"
            >
              {isDark ? (
                <WeatherSunny20Regular className="w-5 h-5 text-[#595959]" />
              ) : (
                <WeatherMoon20Regular className="w-5 h-5 text-[#595959]" />
              )}
              {isDark ? 'Modo claro' : 'Modo escuro'}
            </button>
          </nav>
        </div>

        {/* Footer — Sair (Entrar/Criar conta já ficam no header quando deslogado) */}
        {isLoggedIn && (
          <div className="px-5 py-5 border-t border-[#f2f2f2] flex-shrink-0">
            <button
              type="button"
              onClick={() => {
                onLogout()
                onClose()
              }}
              className="w-full h-11 border border-[#d8d8d8] text-[#595959] font-semibold font-manrope text-sm rounded-xl hover:bg-[#f2f2f2] transition-colors"
            >
              Sair
            </button>
          </div>
        )}
      </div>
    </>
  )
}
