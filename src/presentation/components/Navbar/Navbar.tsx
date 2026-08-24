'use client'

import { useProfile } from '@/presentation/contexts/ProfileContext'
import { usePropertyActions } from '@/presentation/contexts/PropertyActionsContext'
import {
  LineHorizontal320Regular,
  Location20Filled,
  Location20Regular,
  Person20Filled,
  Sparkle20Filled,
  Sparkle20Regular,
} from '@fluentui/react-icons'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import { Logo } from '../Logo/Logo'
import { ThemeToggle } from '../ThemeToggle'
import { LoginModal } from './LoginModal'
import { MobileMenu } from './MobileMenu'
import { ProfileDropdown } from './ProfileDropdown'
import { VisitorDropdown } from './VisitorDropdown'

const USER_NAME_KEY = 'portal-user-name'

// Prontos/Lançamentos e "Fale conosco" saíram do header (pedido Abyara) — seguem
// só no menu (mobile) e nos dropdowns.

// Atalhos com ícone na barra (desktop). "Minhas visitas" carrega badge.
const navLinks: {
  label: string
  activeLabel?: string
  to: string
  icon: typeof Sparkle20Regular
  activeIcon: typeof Sparkle20Filled
  hasBadge?: boolean
}[] = [
  // "30 anos" saiu do header (pedido Pedro, 17/08/2026) — a página segue
  // acessível pelo rodapé e pelo menu mobile.
  // Descobrir (deck estilo Tinder) — agora roda no feed REAL (mesma busca do /busca).
  {
    label: 'Descobrir',
    to: '/descobrir',
    icon: Sparkle20Regular,
    activeIcon: Sparkle20Filled,
  },
  {
    label: 'Minhas visitas',
    to: '/visitas',
    icon: Location20Regular,
    activeIcon: Location20Filled,
    hasBadge: true,
  },
]

type LoginModalStep = 'phone' | 'register'

export const Navbar = () => {
  const pathname = usePathname()
  const { visitIds, isLoggedIn, setLoggedIn } = usePropertyActions()
  const { avatarUrl, userData, setUserData } = useProfile()
  const visitCount = visitIds.size

  // Header transparente sobre o hero da home (pedido Abyara): no topo da home o
  // header fica transparente com texto claro; ao rolar (ou fora da home) fica
  // sólido. A pill destacada só aparece no modo transparente.
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  const transparent = pathname === '/' && !scrolled

  const [userName, setUserName] = useState('')
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false)
  const [loginModalInitialStep, setLoginModalInitialStep] =
    useState<LoginModalStep>('phone')
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  // Hydrate userName from localStorage
  useEffect(() => {
    const storedName = localStorage.getItem(USER_NAME_KEY)
    if (storedName) setUserName(storedName)
  }, [])

  // Display name: prefer profile context name, fallback to login name. Nunca
  // mostra um telefone como "nome" (login por OTP só traz telefone; sem nome
  // real, saúda "Você" em vez de exibir o número).
  const looksLikePhone = (s: string) => /^[\d\s()+-]{8,}$/.test(s.trim())
  const rawName = userData.name?.trim() || userName.trim() || ''
  const displayName = rawName && !looksLikePhone(rawName) ? rawName : 'Você'

  const openLogin = useCallback((step: LoginModalStep = 'phone') => {
    setLoginModalInitialStep(step)
    setIsLoginModalOpen(true)
  }, [])

  // Abre o login quando o chat (ou outro ponto) pede — ex.: limite de 5 msgs
  // da Gaby atingido sem login.
  useEffect(() => {
    const handler = () => openLogin('phone')
    window.addEventListener('portal:open-login', handler)
    return () => window.removeEventListener('portal:open-login', handler)
  }, [openLogin])

  const handleLogin = useCallback(
    (data: { name?: string; phone?: string; email?: string }) => {
      const rawName = data.name?.trim() || ''
      const displayName = rawName
        ? rawName.charAt(0).toUpperCase() + rawName.slice(1)
        : 'Você'
      setUserName(displayName)
      localStorage.setItem(USER_NAME_KEY, displayName)
      // Popula o perfil com o que o usuário informou (merge — não apaga o resto).
      // OTP traz só o telefone; cadastro traz nome/telefone/e-mail.
      setUserData({
        name: rawName || userData.name,
        phone: data.phone || userData.phone,
        email: data.email?.trim() || userData.email,
        cpf: userData.cpf,
      })
      setLoggedIn(true)
      toast.success('Login realizado com sucesso!')
    },
    [setLoggedIn, setUserData, userData],
  )

  const handleLogout = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
    } catch (e) {
      console.error('Logout error', e)
    }
    setLoggedIn(false)
    setUserName('')
    localStorage.removeItem(USER_NAME_KEY)
    setIsDropdownOpen(false)
  }, [setLoggedIn])

  return (
    <>
      <header
        className={`w-full z-40 transition-all sticky top-0 ${
          transparent ? 'bg-transparent' : 'bg-white/60 backdrop-blur-xl'
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-4 lg:px-8">
          <div className="flex items-center justify-between h-16 lg:h-[72px]">
            {/* Left: Logo */}
            <Link href="/" prefetch={false} className="flex-shrink-0">
              <Logo variant={transparent ? 'light' : 'dark'} size="md" />
            </Link>

            {/* Right: Desktop nav links + auth */}
            <div className="hidden lg:flex items-center gap-3">
              <ThemeToggle transparent={transparent} />

              {navLinks.map((item) => {
                const isActive = pathname === item.to
                const Icon =
                  isActive && item.activeIcon ? item.activeIcon : item.icon
                const displayLabel =
                  isActive && item.activeLabel ? item.activeLabel : item.label
                return (
                  <Link
                    key={item.to}
                    href={item.to}
                    prefetch={false}
                    className={`relative flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold font-manrope transition-all ${
                      isActive
                        ? 'border border-transparent'
                        : transparent
                          ? 'border border-white/40 bg-white/10 text-white hover:bg-white/20'
                          : 'border border-[#d8d8d8] bg-white/70 text-[#1a1a1a] hover:bg-white hover:border-[#298ee6]'
                    }`}
                    style={
                      isActive
                        ? { backgroundColor: '#298ee6', color: '#ffffff' }
                        : undefined
                    }
                  >
                    <Icon className="w-[18px] h-[18px]" />
                    <span>{displayLabel}</span>
                    {item.hasBadge && visitCount > 0 && (
                      <span
                        className={`min-w-[20px] h-[20px] flex items-center justify-center rounded-full text-[10px] font-bold px-1 ${
                          isActive
                            ? 'bg-white/30 text-white'
                            : 'bg-[#298ee6] text-white'
                        }`}
                      >
                        {visitCount}
                      </span>
                    )}
                  </Link>
                )
              })}

              {/* "Fale conosco" saiu do header (fica no menu/dropdown) */}

              {/* Auth */}
              {isLoggedIn ? (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setIsDropdownOpen((prev) => !prev)}
                    className="flex items-center justify-center w-10 h-10 rounded-full overflow-hidden focus:outline-none focus:ring-2 focus:ring-[#298ee6] focus:ring-offset-2"
                    aria-label="Menu do perfil"
                  >
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt={displayName}
                        className="w-10 h-10 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-[#298ee6] flex items-center justify-center text-white font-semibold">
                        {displayName.charAt(0).toUpperCase()}
                      </div>
                    )}
                  </button>
                  <ProfileDropdown
                    isOpen={isDropdownOpen}
                    onClose={() => setIsDropdownOpen(false)}
                    userName={displayName}
                    userAvatar={avatarUrl}
                    onLogout={handleLogout}
                  />
                </div>
              ) : (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setIsDropdownOpen((prev) => !prev)}
                    className="flex items-center justify-center w-10 h-10 rounded-full overflow-hidden bg-[#298ee6] hover:bg-[#2180d0] transition-colors"
                    aria-label="Menu de visitante"
                  >
                    <div className="w-10 h-10 rounded-full bg-[#298ee6] flex items-center justify-center text-white">
                      <Person20Filled className="w-5 h-5" />
                    </div>
                  </button>
                  <VisitorDropdown
                    isOpen={isDropdownOpen}
                    onClose={() => setIsDropdownOpen(false)}
                    onLoginClick={() => openLogin('phone')}
                    onCreateAccountClick={() => openLogin('register')}
                  />
                </div>
              )}
            </div>

            {/* Mobile: icon shortcuts — Visitas (badge), Avatar (só logado), Menu.
                O "?" de visitante foi removido do mobile: a sanfona (hambúrguer) já
                tem "Entrar" — evita o menu duplicado. */}
            <div className="lg:hidden flex items-center gap-1">
              {/* Claro/escuro foi pro menu (pedido Pedro 17/08) — liberou a vaga
                  pro Descobrir aparecer na barra. */}

              {/* Descobrir */}
              <Link
                href="/descobrir"
                aria-label="Descobrir"
                className={`flex items-center justify-center w-10 h-10 rounded-full transition-colors ${
                  transparent
                    ? 'text-white hover:bg-white/10'
                    : 'text-[#1a1a1a] hover:bg-[#f2f2f2]'
                }`}
              >
                <Sparkle20Regular className="w-5 h-5" />
              </Link>

              {/* Minhas visitas (com badge) */}
              <Link
                href="/visitas"
                prefetch={false}
                aria-label="Minhas visitas"
                className={`relative flex items-center justify-center w-10 h-10 rounded-full transition-colors ${
                  transparent
                    ? 'text-white hover:bg-white/10'
                    : 'text-[#1a1a1a] hover:bg-[#f2f2f2]'
                }`}
              >
                <Location20Regular className="w-5 h-5" />
                {visitCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] flex items-center justify-center rounded-full bg-[#298ee6] text-white text-[10px] font-bold px-1">
                    {visitCount}
                  </span>
                )}
              </Link>

              {/* Avatar / Auth */}
              {isLoggedIn ? (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setIsDropdownOpen((prev) => !prev)}
                    className="flex items-center justify-center w-10 h-10 rounded-full overflow-hidden focus:outline-none"
                    aria-label="Menu do perfil"
                  >
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt={displayName}
                        className="w-10 h-10 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-[#298ee6] flex items-center justify-center text-white font-semibold text-sm">
                        {displayName.charAt(0).toUpperCase()}
                      </div>
                    )}
                  </button>
                  <ProfileDropdown
                    isOpen={isDropdownOpen}
                    onClose={() => setIsDropdownOpen(false)}
                    userName={displayName}
                    userAvatar={avatarUrl}
                    onLogout={handleLogout}
                  />
                </div>
              ) : null}

              {/* Hamburger — abre o menu mobile completo (inclui Entrar) */}
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(true)}
                aria-label="Abrir menu"
                className={`flex items-center justify-center w-10 h-10 rounded-full transition-colors ${
                  transparent
                    ? 'text-white hover:bg-white/10'
                    : 'text-[#1a1a1a] hover:bg-[#f2f2f2]'
                }`}
              >
                <LineHorizontal320Regular className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Login Modal */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        onLogin={handleLogin}
        initialStep={loginModalInitialStep}
      />

      {/* Mobile Menu */}
      <MobileMenu
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
        isLoggedIn={isLoggedIn}
        userName={displayName}
        userAvatar={avatarUrl}
        onLogout={handleLogout}
        onLoginClick={() => openLogin('phone')}
        onCreateAccountClick={() => openLogin('register')}
      />
    </>
  )
}
