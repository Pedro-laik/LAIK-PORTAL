'use client'

import type { IProperty } from '@/domain/models'
import { siteSections } from '@/infra/config/siteSections'
import { fetchProperties } from '@/infra/services/api'
import { PropertyImage } from '@/presentation/components/PropertyImage'
import { defaultAssistant } from '@/presentation/config/assistant'
import { salePriceValue } from '@/presentation/utils/priceLabel'
import { type HomeTab, homeTabs } from '@/presentation/config/homeTabs'
import {
  AreaIcon,
  BathroomIcon,
  BedroomIcon,
  ParkingIcon,
} from '@/presentation/components/icons/PropertyIcons'
import { usePropertyActions } from '@/presentation/contexts/PropertyActionsContext'
import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'

// Abas por tenant (ver homeTabs): categoria no Abyara, finalidade no Prontos.
const TABS: HomeTab[] = homeTabs()
const DEFAULT_TAB: HomeTab = TABS[0]

const Badge = ({ label }: { label: string }) => (
  <span
    className={`flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium leading-4 ${
      label === 'Exclusivo'
        ? 'bg-[#404040] text-white'
        : 'bg-[#f2f2f2] text-[#1a1a1a]'
    }`}
  >
    {label}
  </span>
)

const SmallCard = ({
  property,
  isActive,
  onClick,
}: {
  property: IProperty
  isActive?: boolean
  onClick?: () => void
}) => (
  <button
    type="button"
    onClick={onClick}
    className={`flex rounded-2xl border overflow-hidden transition-colors bg-white text-left w-full ${
      isActive
        ? 'border-[#298ee6] ring-1 ring-[#298ee6]'
        : 'border-[#d8d8d8] hover:border-[#298ee6]'
    }`}
  >
    <div className="flex-1 p-4 flex flex-col justify-between min-w-0">
      {property.badges?.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-2">
          {property.badges.slice(0, 2).map((badge) => (
            <Badge key={badge} label={badge} />
          ))}
        </div>
      )}
      <p className="text-[#1a1a1a] text-sm font-medium truncate">
        {property.title}
      </p>
      <div className="flex items-center gap-3 mt-1.5 text-[#595959]">
        {property.area > 0 && (
          <span className="flex items-center gap-1 text-[11px]">
            <AreaIcon /> {property.area} m2
          </span>
        )}
        {property.bedrooms > 0 && (
          <span className="flex items-center gap-1 text-[11px]">
            <BedroomIcon /> {property.bedrooms}
          </span>
        )}
        {property.bathrooms > 0 && (
          <span className="flex items-center gap-1 text-[11px]">
            <BathroomIcon /> {property.bathrooms}
          </span>
        )}
        {property.parking > 0 && (
          <span className="flex items-center gap-1 text-[11px]">
            <ParkingIcon /> {property.parking}
          </span>
        )}
      </div>
      {property.salePrice && (
        <p className="text-[#1a1a1a] font-bold text-base mt-2">
          {/* "Breve Lançamento" (sem preço) → "Sob consulta" (Nathalia 17/08) */}
          {salePriceValue(property)}
        </p>
      )}
    </div>
  </button>
)

export const PropertyListingFeatured = () => {
  const enabled = siteSections.destaques.enabled
  const [activeTab, setActiveTab] = useState<HomeTab>(DEFAULT_TAB)
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [properties, setProperties] = useState<IProperty[]>([])
  const [loading, setLoading] = useState(true)
  const { discardIds } = usePropertyActions()

  useEffect(() => {
    if (!enabled) return
    let cancelled = false

    const loadProperties = async () => {
      try {
        setLoading(true)
        setSelectedIndex(0)
        const result = await fetchProperties({
          ...activeTab.filter,
          page: 1,
          perPage: 5,
        })
        if (!cancelled) setProperties(result.properties)
      } catch {
        if (!cancelled) setProperties([])
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadProperties()

    return () => {
      cancelled = true
    }
  }, [activeTab, enabled])

  const visibleProperties = useMemo(
    () => properties.filter((p) => !discardIds.has(p.id)),
    [properties, discardIds],
  )

  const safeIndex =
    selectedIndex >= visibleProperties.length ? 0 : selectedIndex
  const featured = visibleProperties[safeIndex]
  const sideCards = visibleProperties.filter((_, i) => i !== safeIndex)

  if (!enabled) return null

  return (
    <section className="bg-white py-8">
      <div className="max-w-[1440px] mx-auto px-4 lg:px-8 flex flex-col gap-6">
        <h2 className="font-bold text-2xl leading-8 tracking-[-0.8px] text-[#1a1a1a] font-manrope text-center">
          {siteSections.destaques.title}
        </h2>

        <div className="flex gap-4 items-center justify-center relative">
          {TABS.length > 1 && (
            // Scroller: 4 abas não cabem em 375px — rola em vez de vazar.
            <div className="max-w-full overflow-x-auto [&::-webkit-scrollbar]:hidden">
            <div className="bg-white border border-[#d8d8d8] inline-flex items-center justify-center p-1 rounded-3xl">
              {TABS.map((tab) => (
                <button
                  key={tab.label}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab)
                    // Não troca o assistente: mantém o padrão do tenant (Gaby no
                    // Abyara, May no Prontos).
                    window.dispatchEvent(
                      new CustomEvent('assistant-change', {
                        detail: defaultAssistant(),
                      }),
                    )
                  }}
                  className={`px-3 sm:px-4 py-1 rounded-3xl text-sm font-medium leading-6 tracking-[-0.4px] transition-all whitespace-nowrap ${
                    activeTab.label === tab.label
                      ? 'bg-[#298ee6] text-white'
                      : 'text-[#808080]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            </div>
          )}
          <Link
            href={`/busca?${activeTab.query}`}
            prefetch={false}
            className="hidden sm:block absolute right-0 top-1/2 -translate-y-1/2 font-bold text-base leading-6 tracking-[-0.4px] text-[#298ee6] whitespace-nowrap"
          >
            Ver todos
          </Link>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16 text-[#808080] font-manrope text-sm">
            Carregando destaques...
          </div>
        ) : featured ? (
          <div className="flex flex-col lg:flex-row gap-4 lg:gap-6">
            <Link
              href={`/imovel/${featured.id}`}
              prefetch={false}
              className="lg:w-[55%] flex-shrink-0 group"
            >
              <div className="relative rounded-2xl overflow-hidden aspect-square sm:aspect-[4/3]">
                <PropertyImage
                  src={featured.image}
                  title={featured.title}
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                {featured.badges?.length > 0 && (
                  <div className="absolute top-4 left-4 flex flex-wrap gap-2 z-10">
                    {featured.badges.slice(0, 2).map((badge) => (
                      <Badge key={badge} label={badge} />
                    ))}
                  </div>
                )}
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent p-5">
                  <p className="text-white font-bold text-base sm:text-lg font-manrope leading-tight">
                    {featured.title}
                  </p>
                  <div className="flex items-center gap-4 mt-2 text-white/80">
                    {featured.area > 0 && (
                      <span className="flex items-center gap-1 text-xs">
                        <AreaIcon className="size-4" /> {featured.area} m2
                      </span>
                    )}
                    {featured.bedrooms > 0 && (
                      <span className="flex items-center gap-1 text-xs">
                        <BedroomIcon className="size-4" /> {featured.bedrooms}
                      </span>
                    )}
                    {featured.bathrooms > 0 && (
                      <span className="flex items-center gap-1 text-xs">
                        <BathroomIcon className="size-4" /> {featured.bathrooms}
                      </span>
                    )}
                    {featured.parking > 0 && (
                      <span className="flex items-center gap-1 text-xs">
                        <ParkingIcon className="size-4" /> {featured.parking}
                      </span>
                    )}
                  </div>
                  {featured.salePrice && (
                    <p className="text-white font-bold text-xl sm:text-2xl font-manrope mt-2">
                      {/* "Breve Lançamento" → "Sob consulta" (Nathalia 17/08) */}
                      {salePriceValue(featured)}
                    </p>
                  )}
                </div>
              </div>
            </Link>

            <div className="flex-1 flex flex-col gap-3 lg:gap-4">
              {sideCards.map((property) => {
                const originalIndex = visibleProperties.indexOf(property)
                return (
                  <SmallCard
                    key={property.id}
                    property={property}
                    isActive={false}
                    onClick={() => setSelectedIndex(originalIndex)}
                  />
                )
              })}
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center py-16 text-[#808080] font-manrope text-sm">
            Nenhum destaque disponivel no momento.
          </div>
        )}
      </div>
    </section>
  )
}
