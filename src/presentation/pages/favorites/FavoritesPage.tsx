'use client'

import { useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import {
  MoreHorizontal24Regular,
  HomeAdd24Regular,
  ArrowUp24Regular,
  Heart24Regular,
  Heart24Filled,
  ChevronLeft24Regular,
  Delete24Regular,
  Edit24Regular,
} from '@fluentui/react-icons'
import { Navbar } from '@/presentation/components/Navbar'
import { LyaFloatingBar } from '@/presentation/components/LyaFloatingBar/LyaFloatingBar'
import { Footer, PropertyCardCompact } from '@/presentation/components'
import { MOCK_PROPERTIES } from '@/infra/mocks'
import type { IProperty } from '@/domain/models'
import { usePropertyActions } from '@/presentation/contexts/PropertyActionsContext'
import { useFavorites, type FavoriteList } from '@/presentation/contexts/FavoritesContext'
import { CreateListModal } from './components'
import { toast } from 'react-toastify'
import Link from 'next/link'

/* ─── Favorite List Card ─── */
interface FavoriteListCardProps {
  name: string
  count: number
  images: string[]
  showOptions?: boolean
  onOptions?: () => void
  onClick?: () => void
}

const FavoriteListCard = ({
  name,
  count,
  images,
  showOptions = false,
  onOptions,
  onClick,
}: FavoriteListCardProps) => (
  <div className="flex flex-col gap-4 flex-1 min-w-0 cursor-pointer group" onClick={onClick}>
    {/* Thumbnail grid */}
    <div className="relative aspect-square rounded-3xl overflow-hidden bg-[#e6e6e6]">
      {images.length > 0 ? (
        <div className="absolute inset-0 grid grid-cols-2 grid-rows-2 gap-[2px]">
          {images.slice(0, 4).map((img, i) => (
            <div
              key={i}
              className={`relative ${images.length === 1 ? 'col-span-2 row-span-2' : ''}`}
            >
              <img
                src={img}
                alt=""
                className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="absolute inset-0 flex items-center justify-center">
          <Heart24Regular className="size-10 text-[#d8d8d8]" />
        </div>
      )}

      {/* Options button */}
      {showOptions && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onOptions?.()
          }}
          className="absolute top-2 right-2 flex items-center justify-center size-10 rounded-full bg-white/70 hover:bg-white transition-colors opacity-0 group-hover:opacity-100"
        >
          <MoreHorizontal24Regular className="size-5 text-[#1a1a1a]" />
        </button>
      )}
    </div>

    {/* Info */}
    <div className="flex flex-col">
      <p className="font-manrope font-bold text-base leading-6 tracking-[-0.4px] text-[#1a1a1a]">
        {name}
      </p>
      <p className="font-manrope font-medium text-xs leading-4 text-[#808080]">
        {count} {count === 1 ? 'imóvel' : 'imóveis'}
      </p>
    </div>
  </div>
)

/* ─── List Options Dropdown ─── */
function ListOptionsDropdown({
  listId,
  onRename,
  onDelete,
  onClose,
}: {
  listId: string
  onRename: () => void
  onDelete: () => void
  onClose: () => void
}) {
  return (
    <div className="fixed inset-0 z-50" onClick={onClose}>
      <div
        className="absolute bg-white rounded-xl shadow-[0px_4px_24px_rgba(0,0,0,0.12)] py-2 w-48"
        style={{ top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onRename}
          className="flex items-center gap-3 w-full px-4 py-2.5 hover:bg-[#f2f2f2] transition-colors"
        >
          <Edit24Regular className="size-5 text-[#595959]" />
          <span className="font-manrope text-sm text-[#1a1a1a]">Renomear lista</span>
        </button>
        <button
          type="button"
          onClick={onDelete}
          className="flex items-center gap-3 w-full px-4 py-2.5 hover:bg-[#f2f2f2] transition-colors"
        >
          <Delete24Regular className="size-5 text-[#d32f2f]" />
          <span className="font-manrope text-sm text-[#d32f2f]">Excluir lista</span>
        </button>
      </div>
    </div>
  )
}

/* ─── Main Component ─── */
export const FavoritesPage = () => {
  const { favoriteIds, favoritePropertyCache, toggleFavorite } = usePropertyActions()
  const {
    lists,
    createList,
    deleteList,
    addToList,
    removeFromList,
    renameList,
    setDefaultList,
    openFavoriteFlow,
    setFlowStep,
  } = useFavorites()

  const searchParams = useSearchParams()

  // Local UI state
  const [selectedList, setSelectedList] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [optionsListId, setOptionsListId] = useState<string | null>(null)
  const [renameTarget, setRenameTarget] = useState<{ id: string; name: string } | null>(null)

  // If navigated with ?list=xxx, auto-select that list
  useEffect(() => {
    const listParam = searchParams.get('list')
    if (listParam && lists.some((l) => l.id === listParam)) {
      setSelectedList(listParam)
    }
  }, [searchParams, lists])

  // Build the complete set of favorited property IDs:
  // union of favoriteIds (global) + all propertyIds across every list
  const allFavoriteIds = new Set(favoriteIds)
  for (const list of lists) {
    for (const pid of list.propertyIds) {
      allFavoriteIds.add(pid)
    }
  }

  // Resolve an id to its property — snapshot cache first (real API properties
  // don't exist in MOCK_PROPERTIES), falling back to the mock array.
  const resolveProperty = (id: string): IProperty | undefined =>
    favoritePropertyCache[id] ?? MOCK_PROPERTIES.find((p) => p.id === id)

  // Get all favorited properties (union of both sources)
  const favoritedProperties = [...allFavoriteIds]
    .map(resolveProperty)
    .filter((p): p is IProperty => p != null)

  // Current list being viewed
  const currentList = selectedList ? lists.find((l) => l.id === selectedList) : null

  // Properties for current view
  const viewProperties = currentList
    ? currentList.propertyIds.map(resolveProperty).filter((p): p is IProperty => p != null)
    : favoritedProperties

  // Helper to get images for a list
  const getListImages = (list: FavoriteList) =>
    list.propertyIds
      .map(resolveProperty)
      .filter((p): p is IProperty => p != null)
      .slice(0, 4)
      .map((p) => p.image)

  // Handle creating a new list from the page
  const handleCreateList = (name: string) => {
    const id = createList(name)
    setShowCreateModal(false)
    setDefaultList(id)
    toast.success(`Lista "${name}" criada com sucesso!`)
  }

  const handleDeleteList = (listId: string) => {
    deleteList(listId)
    setOptionsListId(null)
    if (selectedList === listId) setSelectedList(null)
    toast.info('Lista excluída')
  }

  const handleRemoveFromList = (propertyId: string) => {
    if (currentList) {
      removeFromList(currentList.id, propertyId)
    }
    // Also unfavorite globally
    if (favoriteIds.has(propertyId)) {
      toggleFavorite(propertyId)
    }
    toast.info('Imóvel removido dos favoritos.')
  }

  /** Remove property from favorites globally + from ALL lists */
  const handleRemoveGlobal = (propertyId: string) => {
    // Remove from global favoriteIds
    if (favoriteIds.has(propertyId)) {
      toggleFavorite(propertyId)
    }
    // Remove from every list that contains it
    for (const list of lists) {
      if (list.propertyIds.includes(propertyId)) {
        removeFromList(list.id, propertyId)
      }
    }
    toast.info('Imóvel removido dos favoritos.')
  }

  const handleRenameList = (name: string) => {
    if (renameTarget) {
      renameList(renameTarget.id, name)
      toast.success('Nome da lista atualizado!')
    }
    setRenameTarget(null)
  }

  /* ─── List Detail View ─── */
  if (currentList) {
    return (
      <div className="min-h-screen bg-white">
        <Navbar />
        <main className="max-w-[1440px] mx-auto px-4 lg:px-8 pb-28">
          {/* Back + Title */}
          <div className="flex items-center gap-4 py-6">
            <button
              type="button"
              onClick={() => setSelectedList(null)}
              className="flex items-center justify-center size-10 rounded-full hover:bg-[#f2f2f2] transition-colors"
            >
              <ChevronLeft24Regular className="size-6 text-[#1a1a1a]" />
            </button>
            <h1 className="font-manrope font-bold text-2xl leading-8 tracking-[-0.8px] text-[#1a1a1a]">
              {currentList.name}
            </h1>
          </div>

          {/* Properties grid */}
          {viewProperties.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-[23px] gap-y-8">
              {viewProperties.map((property) => (
                <PropertyCardCompact
                  key={property.id}
                  property={property}
                  actions={
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleRemoveFromList(property.id)}
                        className="flex items-center justify-center gap-2 flex-1 py-2.5 rounded-full border border-[#d8d8d8] font-manrope text-sm font-medium text-[#595959] hover:bg-[#f2f2f2] transition-colors"
                      >
                        <Heart24Filled className="size-4 text-[#f06292]" />
                        Remover
                      </button>
                      <Link
                        href={`/imovel/${property.id}`}
                        className="flex items-center justify-center flex-1 py-2.5 rounded-full font-manrope text-sm font-semibold text-white transition-colors hover:opacity-90"
                        style={{ backgroundColor: '#298ee6' }}
                      >
                        Ver imóvel
                      </Link>
                    </div>
                  }
                />
              ))}
            </div>
          ) : (
            /* Empty state for list */
            <div className="flex flex-col items-center justify-center py-24 gap-4">
              <div className="w-20 h-20 rounded-full bg-[#f2f2f2] flex items-center justify-center">
                <Heart24Regular className="size-8 text-[#808080]" />
              </div>
              <h2 className="font-manrope text-lg font-bold text-[#1a1a1a] text-center">
                Você ainda não tem imóveis favoritos.
              </h2>
              <p className="font-manrope text-sm text-[#808080] text-center max-w-md">
                Simplifique suas escolhas. Clique no ícone abaixo em imóveis que você gostou e quer
                favoritar.
              </p>
              <Heart24Filled className="size-8 text-[#1a1a1a]" />
              <Link
                href="/busca"
                className="mt-2 px-8 py-3 rounded-full bg-[#298ee6] text-white font-manrope text-sm font-semibold hover:bg-[#2180d0] transition-colors"
              >
                Procurar imóveis
              </Link>
            </div>
          )}
        </main>
        <LyaFloatingBar />
        <Footer />
      </div>
    )
  }

  /* ─── Main Lists View ─── */
  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      <main className="max-w-[1440px] mx-auto px-4 lg:px-8 pb-28">
        {/* Breadcrumbs */}
        <div className="flex items-center py-4">
          <p className="font-manrope font-medium text-xs leading-4 text-[#808080]">
            Início &gt; Favoritos
          </p>
        </div>

        <div className="flex flex-col gap-6 py-6">
          {/* Header row */}
          <div className="flex items-center gap-6 h-10">
            <h1 className="font-manrope font-bold text-2xl leading-8 tracking-[-0.8px] text-[#1a1a1a] shrink-0">
              Favoritos
            </h1>
            <div className="flex-1" />
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="flex items-center gap-2 shrink-0"
            >
              <HomeAdd24Regular className="size-6 text-[#298ee6]" />
              <span className="font-manrope font-bold text-base leading-6 tracking-[-0.4px] text-[#298ee6]">
                Criar lista
              </span>
            </button>
          </div>

          {/* Lists grid */}
          {lists.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* User lists */}
              {lists.map((list) => (
                <FavoriteListCard
                  key={list.id}
                  name={list.name}
                  count={list.propertyIds.length}
                  images={getListImages(list)}
                  showOptions
                  onOptions={() => setOptionsListId(list.id)}
                  onClick={() => setSelectedList(list.id)}
                />
              ))}
            </div>
          ) : favoritedProperties.length === 0 ? (
            /* Empty state — só quando NÃO há listas E NÃO há favoritos avulsos
               (antes aparecia junto com "Seus imóveis favoritos", contradizendo) */
            <div className="flex flex-col items-center justify-center py-24 gap-4">
              <div className="w-20 h-20 rounded-full bg-[#f2f2f2] flex items-center justify-center">
                <Heart24Regular className="size-8 text-[#808080]" />
              </div>
              <h2 className="font-manrope text-lg font-bold text-[#1a1a1a] text-center">
                Você ainda não tem imóveis favoritos.
              </h2>
              <p className="font-manrope text-sm text-[#808080] text-center max-w-md">
                Favorite imóveis durante a busca e eles aparecerão aqui.
              </p>
              <Link
                href="/busca"
                className="mt-2 px-8 py-3 rounded-full bg-[#298ee6] text-white font-manrope text-sm font-semibold hover:bg-[#2180d0] transition-colors"
              >
                Procurar imóveis
              </Link>
            </div>
          ) : null}

          {/* Individual favorited properties (only on main view) */}
          {favoritedProperties.length > 0 && (
            <div className="flex flex-col gap-6 mt-4">
              <h2 className="font-manrope font-bold text-xl leading-7 tracking-[-0.6px] text-[#1a1a1a]">
                Seus imóveis favoritos
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-[23px] gap-y-8">
                {favoritedProperties.map((property) => (
                  <PropertyCardCompact
                    key={property.id}
                    property={property}
                    actions={
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleRemoveGlobal(property.id)}
                          className="flex items-center justify-center gap-2 flex-1 py-2.5 rounded-full border border-[#d8d8d8] font-manrope text-sm font-medium text-[#595959] hover:bg-[#f2f2f2] transition-colors"
                        >
                          <Heart24Filled className="size-4 text-[#f06292]" />
                          Remover
                        </button>
                        <Link
                          href={`/imovel/${property.id}`}
                          className="flex items-center justify-center flex-1 py-2.5 rounded-full font-manrope text-sm font-semibold text-white transition-colors hover:opacity-90"
                          style={{ backgroundColor: '#298ee6' }}
                        >
                          Ver imóvel
                        </Link>
                      </div>
                    }
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Scroll-to-top button */}
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className="fixed bottom-6 right-6 z-30 flex items-center justify-center size-10 rounded-full bg-white shadow-[0px_2px_8px_rgba(0,0,0,0.12)] hover:shadow-[0px_4px_16px_rgba(0,0,0,0.16)] transition-shadow"
      >
        <ArrowUp24Regular className="size-5 text-[#1a1a1a]" />
      </button>

      {/* Lya floating bar */}
      <LyaFloatingBar />

      {/* Create list modal (from page) */}
      <CreateListModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSave={handleCreateList}
      />

      {/* List options dropdown */}
      {optionsListId && (
        <ListOptionsDropdown
          listId={optionsListId}
          onRename={() => {
            const list = lists.find((l) => l.id === optionsListId)
            if (list) setRenameTarget({ id: list.id, name: list.name })
            setOptionsListId(null)
          }}
          onDelete={() => handleDeleteList(optionsListId)}
          onClose={() => setOptionsListId(null)}
        />
      )}

      {/* Rename list modal */}
      <CreateListModal
        isOpen={renameTarget !== null}
        onClose={() => setRenameTarget(null)}
        onSave={handleRenameList}
        title="Editar nome da lista"
        initialName={renameTarget?.name ?? ''}
      />

      <Footer />
    </div>
  )
}
