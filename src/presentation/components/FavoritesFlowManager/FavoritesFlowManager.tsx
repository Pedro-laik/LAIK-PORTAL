'use client'

import { useFavorites } from '@/presentation/contexts/FavoritesContext'
import { usePropertyActions } from '@/presentation/contexts/PropertyActionsContext'
import {
  CreateListModal,
  SelectListModal,
} from '@/presentation/pages/favorites/components'
import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { toast } from 'react-toastify'

/* Heart icon for toasts */
const HeartFilledIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <path
      d="M12.82 5.58L12 6.4l-.82-.82a5.375 5.375 0 0 0-7.606 0 5.375 5.375 0 0 0 0 7.606L12 21.58l8.426-8.394a5.375 5.375 0 0 0 0-7.606 5.375 5.375 0 0 0-7.606 0z"
      fill="#f06292"
    />
  </svg>
)

/**
 * Global component that renders favorites modals based on flow state.
 * Must be rendered once at app level (inside providers.tsx).
 */
export function FavoritesFlowManager() {
  const {
    flowState,
    advanceFlow,
    closeFlow,
    setFlowStep,
    lists,
    openFavoriteFlow,
  } = useFavorites()
  const { toggleFavorite, isFavorite } = usePropertyActions()

  const { step, propertyId, property } = flowState

  /* Listen for "Alterar" clicks from toast */
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail
      if (detail?.propertyId) {
        openFavoriteFlow(detail.propertyId)
        // Force select-list step since user explicitly wants to change
        setFlowStep('select-list')
      }
    }
    window.addEventListener('portal:change-favorite-list', handler)
    return () =>
      window.removeEventListener('portal:change-favorite-list', handler)
  }, [openFavoriteFlow, setFlowStep])

  if (step === 'idle') return null

  const showToast = (listName: string, pid: string) => {
    toast.success(
      <span className="flex items-center gap-2">
        <span>
          Imóvel adicionado à lista <strong>{listName}</strong>
        </span>
        <button
          type="button"
          onClick={() => {
            window.dispatchEvent(
              new CustomEvent('portal:change-favorite-list', {
                detail: { propertyId: pid },
              }),
            )
          }}
          className="font-semibold text-[#298ee6] hover:underline ml-1 whitespace-nowrap"
        >
          Alterar
        </button>
      </span>,
      { icon: <HeartFilledIcon /> },
    )
  }

  const handleSelectList = (listId: string) => {
    const list = lists.find((l) => l.id === listId)
    if (propertyId && !isFavorite(propertyId)) {
      toggleFavorite(propertyId, property ?? undefined)
    }
    advanceFlow({ type: 'select-list', listId })
    if (list && propertyId) {
      showToast(list.name, propertyId)
    }
  }

  const handleCreateList = (name: string) => {
    if (propertyId && !isFavorite(propertyId)) {
      toggleFavorite(propertyId, property ?? undefined)
    }
    advanceFlow({ type: 'create-list', name })
    if (propertyId) {
      showToast(name, propertyId)
    }
  }

  const content = (
    <>
      {/* Select list modal */}
      <SelectListModal
        isOpen={step === 'select-list'}
        onClose={closeFlow}
        onSelectList={handleSelectList}
        onCreateNew={() => setFlowStep('create-list')}
        propertyId={propertyId}
      />

      {/* Create list modal */}
      <CreateListModal
        isOpen={step === 'create-list'}
        onClose={closeFlow}
        onSave={handleCreateList}
      />
    </>
  )

  if (typeof document === 'undefined') return null
  return createPortal(content, document.body)
}
