'use client'

import { useFavorites } from '@/presentation/contexts/FavoritesContext'
import { usePropertyActions } from '@/presentation/contexts/PropertyActionsContext'
import type { IProperty } from '@/domain/models'
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { toast } from 'react-toastify'

/* ── SVG Icons ── */

const DismissIcon = ({ filled }: { filled?: boolean }) => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 18 18"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M3.3 3.41l.053-.06a.563.563 0 0 1 .735-.053l.06.053L9 8.205l4.852-4.853a.563.563 0 0 1 .795.795L9.795 9l4.852 4.852a.563.563 0 0 1 .053.735l-.053.06a.563.563 0 0 1-.735.053l-.06-.053L9 9.795l-4.852 4.852a.563.563 0 0 1-.795-.795L8.205 9 3.353 4.148a.563.563 0 0 1-.053-.735z"
      fill={filled ? '#ffffff' : 'currentColor'}
    />
  </svg>
)

const PinPlusIcon = ({ filled }: { filled?: boolean }) => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M12 2a7.5 7.5 0 0 1 7.5 7.5c0 2.568-1.263 4.862-3.137 7.069a25.2 25.2 0 0 1-3.476 3.39l-.387.31-.5.371-.5-.37-.387-.311a25.2 25.2 0 0 1-3.476-3.39C5.763 14.363 4.5 12.069 4.5 9.5A7.5 7.5 0 0 1 12 2z"
      fill="currentColor"
    />
    <line
      x1="12"
      y1="6.5"
      x2="12"
      y2="12.5"
      stroke={filled ? '#298ee6' : 'white'}
      strokeWidth={filled ? 2 : 1.8}
      strokeLinecap="round"
    />
    <line
      x1="9"
      y1="9.5"
      x2="15"
      y2="9.5"
      stroke={filled ? '#298ee6' : 'white'}
      strokeWidth={filled ? 2 : 1.8}
      strokeLinecap="round"
    />
  </svg>
)

const HeartIcon = ({ filled }: { filled?: boolean }) => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    {filled ? (
      <path
        d="M12.82 5.58L12 6.4l-.82-.82a5.375 5.375 0 0 0-7.606 0 5.375 5.375 0 0 0 0 7.606L12 21.58l8.426-8.394a5.375 5.375 0 0 0 0-7.606 5.375 5.375 0 0 0-7.606 0z"
        fill="#f06292"
      />
    ) : (
      <path
        d="M12.82 5.58L12 6.4l-.82-.82a5.375 5.375 0 0 0-7.606 0 5.375 5.375 0 0 0 0 7.606L12 21.58l8.426-8.394a5.375 5.375 0 0 0 0-7.606 5.375 5.375 0 0 0-7.606 0z"
        fill="currentColor"
      />
    )}
  </svg>
)

/* ── Login Modal ── */

function LoginModal({
  onClose,
  onLogin,
}: { onClose: () => void; onLogin: () => void }) {
  return (
    <div className="fixed inset-0 z-[60]" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40" />
      <div
        className="absolute inset-0 flex items-center justify-center p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-white rounded-2xl w-full max-w-[400px] p-8 shadow-2xl">
          <h2 className="font-manrope text-xl font-bold text-[#1a1a1a] mb-2">
            Faça login para continuar
          </h2>
          <p className="font-manrope text-sm text-[#808080] mb-6">
            Para descartar, favoritar ou agendar visitas, você precisa estar
            logado.
          </p>

          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={onLogin}
              className="w-full py-3 rounded-xl text-white font-manrope text-sm font-semibold transition-colors hover:opacity-90"
              style={{ backgroundColor: '#298ee6' }}
            >
              Entrar com minha conta
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-3 rounded-xl font-manrope text-sm font-medium text-[#808080] hover:text-[#595959] transition-colors"
            >
              Cancelar
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ── Main Component ── */

interface PropertyHoverActionsProps {
  /** Imóvel completo — necessário p/ cachear os dados ao favoritar/descartar/
   *  visitar (imóveis reais da API não existem no MOCK_PROPERTIES estático). */
  property: IProperty
  /** Extra classes for the container (e.g. positioning) */
  className?: string
  /**
   * Tamanho do pill. 'sm' (padrão) = hover dos cards. 'lg' = barra flutuante do
   * detalhe, dimensionada p/ ficar do MESMO tamanho da barra da Gaby (~78px).
   */
  size?: 'sm' | 'lg'
}

export function PropertyHoverActions({
  property,
  className = '',
  size = 'sm',
}: PropertyHoverActionsProps) {
  const propertyId = property.id
  // 'lg' iguala a altura da barra da Gaby (avatar 54 + py-3 = 78px):
  // botões 48px + py-[15px] = 78px.
  const btnSize = size === 'lg' ? 'size-12' : 'size-10'
  const padding = size === 'lg' ? 'gap-1.5 px-4 py-[15px]' : 'gap-1 px-3 py-2'
  const {
    isLoggedIn,
    setLoggedIn,
    toggleDiscard,
    toggleFavorite,
    toggleVisit,
    isDiscarded,
    isFavorite,
    isVisited,
  } = usePropertyActions()

  const { lists, defaultListId, addToList, openFavoriteFlow } = useFavorites()

  const [showLogin, setShowLogin] = useState(false)

  const discarded = isDiscarded(propertyId)
  const favorited = isFavorite(propertyId)
  const visited = isVisited(propertyId)

  const handleAction = (action: 'discard' | 'favorite' | 'visit') => {
    if (!isLoggedIn) {
      setShowLogin(true)
      return
    }

    switch (action) {
      case 'discard':
        toggleDiscard(propertyId, property)
        if (!discarded) {
          toast.success('Imóvel descartado', {
            icon: <DismissIcon />,
          })
        } else {
          toast.success('Imóvel restaurado', {
            icon: <DismissIcon />,
          })
        }
        break
      case 'favorite':
        if (favorited) {
          // Already favorited → unfavorite
          toggleFavorite(propertyId)
          toast.info('Removido dos favoritos', {
            icon: <HeartIcon />,
          })
        } else if (lists.length > 0) {
          // Has lists → auto-add to default/most recent list
          const targetListId = defaultListId || lists[lists.length - 1].id
          const targetList = lists.find((l) => l.id === targetListId)
          toggleFavorite(propertyId, property)
          addToList(targetListId, propertyId)
          toast.success(
            <span className="flex items-center gap-2">
              <span>
                Imóvel adicionado à lista <strong>{targetList?.name}</strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  window.dispatchEvent(
                    new CustomEvent('portal:change-favorite-list', {
                      detail: { propertyId },
                    }),
                  )
                }}
                className="font-semibold text-[#298ee6] hover:underline ml-1 whitespace-nowrap"
              >
                Alterar
              </button>
            </span>,
            { icon: <HeartIcon filled /> },
          )
        } else {
          // No lists → open flow (shows empty state + create list)
          openFavoriteFlow(propertyId, property)
        }
        break
      case 'visit':
        toggleVisit(propertyId, property)
        if (!visited) {
          toast.success('Visita agendada', {
            icon: <PinPlusIcon filled />,
          })
        } else {
          toast.info('Visita removida', {
            icon: <PinPlusIcon />,
          })
        }
        break
    }
  }

  return (
    <>
      <div
        className={`flex items-center justify-center rounded-full ${padding} ${className}`}
        style={{
          backgroundImage:
            'linear-gradient(rgba(217, 226, 231, 0.2) 0%, rgba(217, 226, 231, 0) 100%), linear-gradient(90deg, rgba(255, 255, 255, 0.95) 0%, rgba(255, 255, 255, 0.95) 100%)',
          boxShadow:
            'rgba(26, 26, 26, 0.1) 0px 0px 1px 0px, rgba(26, 26, 26, 0.3) 0px 0px 24px 0px',
        }}
      >
        {/* Descartar */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            handleAction('discard')
          }}
          className={`flex items-center justify-center ${btnSize} rounded-lg transition-colors`}
          style={{
            backgroundColor: discarded ? '#404040' : 'transparent',
            color: discarded ? '#ffffff' : '#595959',
          }}
          aria-label="Descartar"
        >
          <DismissIcon filled={discarded} />
        </button>

        {/* Agendar Visita (centro — MESMO tamanho dos outros p/ ficar nivelado;
            destaque só pela cor, sem tamanho maior/anel que "pulava" pra cima). */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            handleAction('visit')
          }}
          className={`flex items-center justify-center ${btnSize} rounded-full transition-colors`}
          style={{
            backgroundColor: visited ? '#298ee6' : '#eaf4fd',
            color: visited ? '#ffffff' : '#298ee6',
          }}
          aria-label="Agendar visita"
        >
          <PinPlusIcon filled={visited} />
        </button>

        {/* Favoritar */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            handleAction('favorite')
          }}
          className={`flex items-center justify-center ${btnSize} rounded-full transition-colors`}
          style={{
            color: favorited ? '#f06292' : '#595959',
          }}
          aria-label="Favoritar"
        >
          <HeartIcon filled={favorited} />
        </button>
      </div>

      {/* Login modal — portal to body so it escapes overflow:hidden */}
      {showLogin &&
        createPortal(
          <LoginModal
            onClose={() => setShowLogin(false)}
            onLogin={() => {
              setLoggedIn(true)
              setShowLogin(false)
              toast.success('Login realizado com sucesso!')
            }}
          />,
          document.body,
        )}
    </>
  )
}
