'use client'

import { Dismiss24Regular, Add24Regular, Heart24Regular } from '@fluentui/react-icons'
import { useFavorites, type FavoriteList } from '@/presentation/contexts/FavoritesContext'
import { MOCK_PROPERTIES } from '@/infra/mocks'

interface SelectListModalProps {
  isOpen: boolean
  onClose: () => void
  onSelectList: (listId: string) => void
  onCreateNew: () => void
  /** If provided, highlight which lists already contain this property */
  propertyId?: string | null
}

export function SelectListModal({
  isOpen,
  onClose,
  onSelectList,
  onCreateNew,
  propertyId,
}: SelectListModalProps) {
  const { lists } = useFavorites()

  if (!isOpen) return null

  const getListImages = (list: FavoriteList) =>
    list.propertyIds
      .map((id) => MOCK_PROPERTIES.find((p) => p.id === id))
      .filter(Boolean)
      .slice(0, 4)
      .map((p) => p!.image)

  const hasLists = lists.length > 0

  return (
    <div className="fixed inset-0 z-[60]" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40" />
      <div
        className="absolute inset-0 flex items-center justify-center p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-white rounded-2xl w-full max-w-[480px] p-8 shadow-2xl relative max-h-[80vh] flex flex-col">
          {/* Close */}
          <button
            type="button"
            onClick={onClose}
            className="absolute top-5 right-5 text-[#808080] hover:text-[#1a1a1a] transition-colors"
          >
            <Dismiss24Regular className="size-6" />
          </button>

          {/* Title */}
          <h2 className="font-manrope font-bold text-xl leading-7 tracking-[-0.6px] text-[#1a1a1a] mb-6">
            Salve nos favoritos
          </h2>

          {hasLists ? (
            <>
              {/* List items */}
              <div className="flex-1 overflow-y-auto flex flex-col gap-3 mb-6">
                {lists.map((list) => {
                  const images = getListImages(list)
                  const alreadyIn = propertyId
                    ? list.propertyIds.includes(propertyId)
                    : false

                  return (
                    <button
                      key={list.id}
                      type="button"
                      onClick={() => onSelectList(list.id)}
                      className={`flex items-center gap-4 p-3 rounded-2xl border transition-colors text-left ${
                        alreadyIn
                          ? 'border-[#298ee6] bg-[#f0f7ff]'
                          : 'border-[#e8e8e8] hover:border-[#298ee6]'
                      }`}
                    >
                      {/* Thumbnail */}
                      <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#e6e6e6] flex-shrink-0">
                        {images.length > 0 ? (
                          <img
                            src={images[0]}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full bg-[#e6e6e6] flex items-center justify-center">
                            <Heart24Regular className="size-5 text-[#d8d8d8]" />
                          </div>
                        )}
                      </div>

                      {/* Info */}
                      <div className="min-w-0 flex-1">
                        <p className="font-manrope font-bold text-sm text-[#1a1a1a] truncate">
                          {list.name}
                        </p>
                        <p className="font-manrope text-xs text-[#808080]">
                          {list.propertyIds.length}{' '}
                          {list.propertyIds.length === 1 ? 'imóvel salvo' : 'imóveis salvos'}
                        </p>
                      </div>

                      {/* Check if already in */}
                      {alreadyIn && (
                        <div className="flex-shrink-0">
                          <svg
                            className="size-5"
                            viewBox="0 0 20 20"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                          >
                            <circle cx="10" cy="10" r="9" fill="#298ee6" />
                            <path
                              d="M6 10.5L8.5 13L14 7.5"
                              stroke="white"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </div>
                      )}
                    </button>
                  )
                })}
              </div>

              {/* Create new list button */}
              <button
                type="button"
                onClick={onCreateNew}
                className="flex items-center gap-3 w-full p-3 rounded-2xl border border-dashed border-[#d8d8d8] hover:border-[#298ee6] hover:text-[#298ee6] transition-colors text-[#595959]"
              >
                <div className="w-16 h-16 rounded-xl bg-[#f2f2f2] flex items-center justify-center flex-shrink-0">
                  <Add24Regular className="size-6" />
                </div>
                <span className="font-manrope font-semibold text-sm">
                  Criar nova lista de favoritos
                </span>
              </button>
            </>
          ) : (
            /* ── Empty state: no lists yet ── */
            <div className="flex flex-col items-center py-8 gap-4">
              {/* Empty thumbnail with heart */}
              <div className="w-32 h-32 rounded-3xl bg-[#f2f2f2] flex items-center justify-center">
                <Heart24Regular className="size-12 text-[#d8d8d8]" />
              </div>

              <p className="font-manrope text-sm text-[#808080] text-center max-w-xs">
                Você ainda não tem imóveis favoritos. Crie uma lista para começar a salvar os
                imóveis que mais te interessam.
              </p>

              {/* Create list CTA */}
              <button
                type="button"
                onClick={onCreateNew}
                className="w-full mt-2 py-3.5 rounded-xl bg-[#298ee6] text-white font-manrope text-sm font-semibold hover:bg-[#2180d0] transition-colors"
              >
                Criar nova lista de favoritos
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
