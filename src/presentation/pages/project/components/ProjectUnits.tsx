'use client'

import type { IProperty } from '@/domain/models'
import { PropertyHoverActions } from '@/presentation/components/PropertyHoverActions'
import {
  AreaIcon,
  BathroomIcon,
  BedroomIcon,
  ParkingIcon,
} from '@/presentation/components/icons/PropertyIcons'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'

interface ProjectUnitsProps {
  units: IProperty[]
  projectName: string
}

/* ── Mini Unit Card ── */
const UnitCard = ({ property }: { property: IProperty }) => (
  <Link
    href={`/imovel/${property.id}`}
    className="flex flex-col gap-3 min-w-[280px] w-[280px] flex-shrink-0 group cursor-pointer"
  >
    <div className="aspect-[4/3] relative rounded-2xl overflow-hidden">
      <img
        src={property.image}
        alt={property.title}
        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
      />
      {/* Hover actions */}
      <PropertyHoverActions property={property} />

      {/* Badges */}
      {property.badges && property.badges.length > 0 && (
        <div className="absolute top-2 left-2 flex gap-1.5">
          {property.badges.map((badge) => (
            <span
              key={badge}
              className={`px-2 py-0.5 rounded-md text-xs font-medium font-manrope ${
                badge === 'Exclusivo'
                  ? 'bg-[#404040] text-white'
                  : badge === 'Destaque'
                    ? 'bg-[#298ee6] text-white'
                    : 'bg-[#f2f2f2] text-[#1a1a1a]'
              }`}
            >
              {badge}
            </span>
          ))}
        </div>
      )}
    </div>

    {/* Info */}
    <div className="flex flex-col gap-1.5">
      <h4 className="font-manrope font-bold text-sm text-[#1a1a1a] truncate group-hover:text-[#298ee6] transition-colors">
        {property.title}
      </h4>
      <p className="font-manrope text-xs text-[#808080] truncate">
        {property.location}
      </p>

      {/* Specs */}
      <div className="flex items-center gap-3 text-[#595959]">
        <div className="flex items-center gap-1">
          <BedroomIcon className="size-3.5" />
          <span className="font-manrope text-xs">{property.bedrooms}</span>
        </div>
        <div className="flex items-center gap-1">
          <AreaIcon className="size-3.5" />
          <span className="font-manrope text-xs">{property.area}m²</span>
        </div>
        {property.bathrooms > 0 && (
          <div className="flex items-center gap-1">
            <BathroomIcon className="size-3.5" />
            <span className="font-manrope text-xs">{property.bathrooms}</span>
          </div>
        )}
        <div className="flex items-center gap-1">
          <ParkingIcon className="size-3.5" />
          <span className="font-manrope text-xs">{property.parking}</span>
        </div>
      </div>

      {/* Price */}
      {property.salePrice && (
        <span className="font-manrope font-bold text-base text-[#1a1a1a]">
          {property.salePrice}
        </span>
      )}
    </div>
  </Link>
)

/* ── Chevron Icons ── */
const ChevronLeftIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
    <path
      d="M12 5l-5 5 5 5"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)
const ChevronRightIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
    <path
      d="M8 5l5 5-5 5"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

export const ProjectUnits = ({ units, projectName }: ProjectUnitsProps) => {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(true)

  const checkScroll = useCallback(() => {
    const el = scrollRef.current
    if (!el) return
    setCanScrollLeft(el.scrollLeft > 4)
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4)
  }, [])

  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    checkScroll()
    el.addEventListener('scroll', checkScroll, { passive: true })
    return () => el.removeEventListener('scroll', checkScroll)
  }, [checkScroll])

  const scroll = (direction: 'left' | 'right') => {
    const el = scrollRef.current
    if (!el) return
    const amount = 300
    el.scrollBy({
      left: direction === 'left' ? -amount : amount,
      behavior: 'smooth',
    })
  }

  if (units.length === 0) return null

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-manrope text-xl font-bold text-[#1a1a1a]">
            Unidades do projeto
          </h3>
          <p className="font-manrope text-sm text-[#808080] mt-0.5">
            {units.length}{' '}
            {units.length === 1 ? 'unidade disponível' : 'unidades disponíveis'}{' '}
            em {projectName}
          </p>
        </div>

        {/* Nav arrows */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => scroll('left')}
            disabled={!canScrollLeft}
            className="w-9 h-9 rounded-full border border-[#d8d8d8] flex items-center justify-center text-[#595959] hover:bg-[#f2f2f2] transition-colors disabled:opacity-30"
          >
            <ChevronLeftIcon />
          </button>
          <button
            type="button"
            onClick={() => scroll('right')}
            disabled={!canScrollRight}
            className="w-9 h-9 rounded-full border border-[#d8d8d8] flex items-center justify-center text-[#595959] hover:bg-[#f2f2f2] transition-colors disabled:opacity-30"
          >
            <ChevronRightIcon />
          </button>
        </div>
      </div>

      {/* Horizontal scroll list */}
      <div
        ref={scrollRef}
        className="flex gap-4 overflow-x-auto scrollbar-hide pb-2"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {units.map((unit) => (
          <UnitCard key={unit.id} property={unit} />
        ))}
      </div>
    </div>
  )
}
