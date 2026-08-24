'use client'

import Link from 'next/link'
import {
  ArrowLeft24Regular,
  ArrowUndo16Regular,
} from '@fluentui/react-icons'
import { PropertyCardCompact, LyaFloatingBar } from '@/presentation/components'
import { MOCK_PROPERTIES } from '@/infra/mocks'
import type { IProperty } from '@/domain/models'
import { usePropertyActions } from '@/presentation/contexts/PropertyActionsContext'
import { toast } from 'react-toastify'

export const DiscardedPage = () => {
  const { discardIds, discardPropertyCache, toggleDiscard } = usePropertyActions()

  // Get actual discarded properties from context — snapshot cache first (real
  // API properties don't exist in MOCK_PROPERTIES), falling back to the mock array.
  const discardedProperties = [...discardIds]
    .map((id) => discardPropertyCache[id] ?? MOCK_PROPERTIES.find((p) => p.id === id))
    .filter((p): p is IProperty => p != null)

  const handleRestore = (propertyId: string) => {
    toggleDiscard(propertyId) // removes from discardIds
    toast.success('Imóvel restaurado.')
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-8 pb-28">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 mb-6">
        <Link
          href="/"
          className="font-manrope text-sm text-[#808080] hover:text-[#298ee6] transition-colors"
        >
          Inicio
        </Link>
        <span className="font-manrope text-sm text-[#808080]">&gt;</span>
        <span className="font-manrope text-sm text-[#1a1a1a] font-medium">
          Descartados
        </span>
      </nav>

      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <Link
          href="/"
          className="w-10 h-10 rounded-full border border-[#d8d8d8] flex items-center justify-center hover:bg-[#f2f2f2] transition-colors"
        >
          <ArrowLeft24Regular className="size-5 text-[#1a1a1a]" />
        </Link>
        <h1 className="font-manrope text-2xl font-bold text-[#1a1a1a]">
          Descartados
        </h1>
        <span className="font-manrope text-sm text-[#808080]">
          ({discardedProperties.length} {discardedProperties.length === 1 ? 'imovel' : 'imoveis'})
        </span>
      </div>

      {/* Content */}
      {discardedProperties.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 gap-4">
          <div className="w-20 h-20 rounded-full bg-[#f2f2f2] flex items-center justify-center">
            <ArrowUndo16Regular className="size-8 text-[#808080]" />
          </div>
          <h2 className="font-manrope text-lg font-bold text-[#1a1a1a] text-center">
            Nenhum imovel descartado.
          </h2>
          <p className="font-manrope text-sm text-[#808080] text-center max-w-md">
            Imoveis que voce descartar durante a busca aparecerão aqui, com opcao de restaurar.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {discardedProperties.map((property) => (
            <PropertyCardCompact
              key={property.id}
              property={property}
              actions={
                <button
                  type="button"
                  onClick={() => handleRestore(property.id)}
                  className="flex items-center justify-center gap-2 w-full py-2.5 rounded-full border border-[#d8d8d8] font-manrope text-sm font-medium text-[#1a1a1a] hover:bg-[#f2f2f2] transition-colors"
                >
                  <ArrowUndo16Regular className="size-4" />
                  Restaurar
                </button>
              }
            />
          ))}
        </div>
      )}

      {/* Lya floating bar */}
      <LyaFloatingBar />
    </div>
  )
}
