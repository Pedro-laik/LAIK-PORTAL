'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import {
  ChevronLeft20Regular,
  ChevronRight20Regular,
} from '@fluentui/react-icons'
import { AreaIcon, BedroomIcon, BathroomIcon, ParkingIcon } from '@/presentation/components/icons/PropertyIcons'
import { PropertyHoverActions } from '@/presentation/components/PropertyHoverActions'
import { ProjectCard } from '@/presentation/pages/search/components/ProjectCard'
import type { IProperty } from '@/domain/models'
import { MOCK_PROPERTIES } from '@/infra/mocks'
import { MOCK_PROJECTS } from '@/infra/mocks/projects'
import { usePropertyActions } from '@/presentation/contexts/PropertyActionsContext'

interface SimilarPropertiesProps {
  currentPropertyId: string
}

const MiniPropertyCard = ({ property }: { property: IProperty }) => (
  <Link
    href={`/imovel/${property.id}`}
    className="flex flex-col gap-3 min-w-[260px] w-[260px] flex-shrink-0 group cursor-pointer"
  >
    <div className="aspect-[4/3] relative rounded-2xl overflow-hidden">
      <img
        src={property.image}
        alt={property.title}
        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
      />
      {property.badges && property.badges.length > 0 && (
        <div className="absolute top-3 left-3 flex gap-1.5 z-10">
          {property.badges.map((badge) => (
            <span
              key={badge}
              className={`px-2 py-0.5 rounded-md text-xs font-medium ${
                badge === 'Exclusivo'
                  ? 'bg-[#404040] text-white'
                  : 'bg-[#f2f2f2] text-[#1a1a1a]'
              }`}
            >
              {badge}
            </span>
          ))}
        </div>
      )}
      {/* Hover action bar */}
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-all duration-200 translate-y-2 group-hover:translate-y-0 z-10">
        <PropertyHoverActions property={property} />
      </div>
    </div>
    <div className="flex flex-col gap-1">
      <p className="font-manrope font-bold text-sm text-[#1a1a1a] truncate">
        {property.title}
      </p>
      <p className="font-manrope text-xs text-[#808080] truncate">
        {property.location}
      </p>
    </div>
    <div className="flex items-center gap-4">
      <div className="flex items-center gap-1.5">
        <AreaIcon className="size-3.5 text-[#595959]" />
        <span className="font-manrope text-xs text-[#595959]">{property.area} m²</span>
      </div>
      {property.bedrooms > 0 && (
        <div className="flex items-center gap-1.5">
          <BedroomIcon className="size-3.5 text-[#595959]" />
          <span className="font-manrope text-xs text-[#595959]">{property.bedrooms}</span>
        </div>
      )}
      {property.bathrooms > 0 && (
        <div className="flex items-center gap-1.5">
          <BathroomIcon className="size-3.5 text-[#595959]" />
          <span className="font-manrope text-xs text-[#595959]">{property.bathrooms}</span>
        </div>
      )}
      {property.parking > 0 && (
        <div className="flex items-center gap-1.5">
          <ParkingIcon className="size-3.5 text-[#595959]" />
          <span className="font-manrope text-xs text-[#595959]">{property.parking}</span>
        </div>
      )}
    </div>
    <div className="flex items-baseline gap-3">
      {property.salePrice && (
        <span className="font-manrope font-bold text-sm text-[#1a1a1a]">
          {property.salePrice}
        </span>
      )}
      {property.rentPrice && (
        <span className="font-manrope text-xs text-[#808080]">
          {property.rentPrice}
        </span>
      )}
    </div>
  </Link>
)

/* ── Scroll helper ── */
const scroll = (containerId: string, direction: 'left' | 'right') => {
  const el = document.getElementById(containerId)
  if (el) {
    el.scrollBy({ left: direction === 'left' ? -280 : 280, behavior: 'smooth' })
  }
}

/* ── Section header with arrows ── */
const SectionHeader = ({ title, scrollId }: { title: string; scrollId: string }) => (
  <div className="flex items-center justify-between">
    <h2 className="font-manrope text-lg font-bold text-[#1a1a1a]">{title}</h2>
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => scroll(scrollId, 'left')}
        className="size-8 flex items-center justify-center rounded-full border border-[#d8d8d8] text-[#595959] hover:bg-[#f2f2f2] transition-colors"
      >
        <ChevronLeft20Regular />
      </button>
      <button
        type="button"
        onClick={() => scroll(scrollId, 'right')}
        className="size-8 flex items-center justify-center rounded-full border border-[#d8d8d8] text-[#595959] hover:bg-[#f2f2f2] transition-colors"
      >
        <ChevronRight20Regular />
      </button>
    </div>
  </div>
)

export const SimilarProperties = ({ currentPropertyId }: SimilarPropertiesProps) => {
  const { discardIds } = usePropertyActions()

  // Get the MoocaCittà project (first project)
  const featuredProject = MOCK_PROJECTS[0]

  // Units belonging to the featured project
  const projectUnits = useMemo(() => {
    if (!featuredProject) return []
    const unitSet = new Set(featuredProject.unitIds)
    return MOCK_PROPERTIES.filter(
      (p) => unitSet.has(p.id) && p.id !== currentPropertyId && !discardIds.has(p.id)
    )
  }, [featuredProject, currentPropertyId, discardIds])

  const properties = useMemo(() => {
    const projectUnitIds = new Set(featuredProject?.unitIds ?? [])
    const filtered = MOCK_PROPERTIES.filter(
      (p) => p.id !== currentPropertyId && !p.sold && !discardIds.has(p.id) && !projectUnitIds.has(p.id)
    )
    const shuffled = [...filtered].sort(() => Math.random() - 0.5)
    return shuffled.slice(0, 10)
  }, [currentPropertyId, discardIds, featuredProject])

  return (
    <div className="flex flex-col gap-10">
      {/* ── Seção 1: Empreendimento (MoocaCittà + unidades inline) ── */}
      {featuredProject && (
        <div className="flex flex-col gap-4">
          <SectionHeader title={featuredProject.name} scrollId="project-scroll" />
          <div
            id="project-scroll"
            className="flex gap-4 overflow-x-auto scrollbar-hide pb-2"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {/* Project card as first item */}
            <div className="min-w-[260px] w-[260px] flex-shrink-0 block">
              <div className="w-full h-full rounded-2xl overflow-hidden">
                <ProjectCard project={featuredProject} />
              </div>
            </div>

            {/* Project unit cards (properties from the project) */}
            {projectUnits.map((property) => (
              <MiniPropertyCard key={property.id} property={property} />
            ))}
          </div>
        </div>
      )}

      {/* ── Seção 2: Inspirado em vistos recentemente ── */}
      {properties.length > 0 && (
        <div className="flex flex-col gap-4">
          <SectionHeader title="Inspirado em vistos recentemente" scrollId="similar-properties-scroll" />
          <div
            id="similar-properties-scroll"
            className="flex gap-4 overflow-x-auto scrollbar-hide pb-2"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {properties.map((property) => (
              <MiniPropertyCard key={property.id} property={property} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
