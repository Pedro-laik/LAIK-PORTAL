'use client'

import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { ChevronRight12Regular } from '@fluentui/react-icons'
import type { IProject, IProperty } from '@/domain/models'
import { isAbcLocation } from '@/infra/converters/AbyaraPropertyConverter'
import { MOCK_PROJECTS } from '@/infra/mocks/projects'
import { MOCK_PROPERTIES } from '@/infra/mocks'
import { LyaFloatingBar } from '@/presentation/components'
import { AreaIcon, BedroomIcon, BathroomIcon, ParkingIcon } from '@/presentation/components/icons/PropertyIcons'
import { PropertyHoverActions } from '@/presentation/components/PropertyHoverActions'
import { ProjectCard } from '@/presentation/pages/search/components/ProjectCard'
import {
  ON_REQUEST,
  RENT_LABEL,
  SALE_LABEL,
  hasPriceValue,
  hasRent,
  rentPriceValue,
  salePriceValue,
} from '@/presentation/utils/priceLabel'
import {
  PropertyDescription,
  PropertyFeatures,
  NeighborhoodSection,
  ScheduleVisitCard,
  AgentContactCard,
  MobilePropertyCTA,
} from '@/presentation/pages/property/components'

/* ── Exclusivo badge icon ── */
const ExclusivoIcon = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
    <circle cx="8" cy="8" r="8" fill="#D4A843" />
    <path d="M4.5 8.5L6.5 10.5L11.5 5.5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

/* ── Eye icon ── */
const EyeIcon = () => (
  <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
    <path d="M10 4.5C5.5 4.5 2 10 2 10s3.5 5.5 8 5.5 8-5.5 8-5.5-3.5-5.5-8-5.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="10" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.5" />
  </svg>
)

/* ── Back button icon ── */
const BackIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
    <path d="M12 5l-5 5 5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

/* ── Share icon ── */
const ShareIcon = () => (
  <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
    <path d="M13.33 12.84l4.5-4.42.05-.07a.59.59 0 00-.05-.77l-4.5-4.42-.06-.05c-.36-.27-.9-.01-.9.47V5.7l-.22.01C8.6 6.01 6.5 8.26 6 12.35c-.06.53.54.85.93.5a9.64 9.64 0 014.45-2.38c.24-.06.5-.1.74-.12l.26-.02v2.17c.06.46.61.67.95.34zm-1.1-6.12l1.15-.08V4.61L16.82 8l-3.44 3.39V9.23l-1.36.12c-1.7.19-3.32.87-4.83 2 .3-1.33.8-2.34 1.47-3.06a5.2 5.2 0 013.57-1.57zM5.5 4A2.5 2.5 0 003 6.5v8A2.5 2.5 0 005.5 17h8a2.5 2.5 0 002.5-2.5v-1a.5.5 0 00-1 0v1c0 .83-.67 1.5-1.5 1.5h-8A1.5 1.5 0 014 14.5v-8C4 5.67 4.67 5 5.5 5h3a.5.5 0 000-1h-3z" fill="currentColor" />
  </svg>
)

/* ── Location pin icon ── */
const LocationPinIcon = () => (
  <svg className="text-[#1a1a1a]" width="24" height="24" viewBox="0 0 20 20" fill="none">
    <path d="M13 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm-1 0a2 2 0 1 0-4 0 2 2 0 0 0 4 0Zm2.95 4.96a7 7 0 1 0-9.9 0l1.52 1.5 2.04 1.98.14.12a2 2 0 0 0 2.64-.12l2.43-2.37 1.13-1.12Zm-9.2-9.2a6 6 0 0 1 8.67 8.3l-.18.19-1.32 1.3-2.23 2.17-.09.08a1 1 0 0 1-1.2 0l-.1-.08-2.97-2.9-.58-.57-.17-.18a6 6 0 0 1 .17-8.31Z" fill="currentColor" />
  </svg>
)

/* ── Chevron icons for carousel ── */
const ChevronLeftIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
    <path d="M12 5l-5 5 5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)
const ChevronRightIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
    <path d="M8 5l5 5-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

/* ── DraggableCarousel — same pattern as SearchResultsPage ── */
const DraggableCarousel = ({ children }: { children: React.ReactNode }) => {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    el.scrollLeft = 0

    let active = false
    let dragging = false
    let startX = 0
    let scrollStart = 0
    let moved = false

    const snapToNearest = () => {
      const firstItem = el.firstElementChild as HTMLElement | null
      if (!firstItem) return
      const stride = firstItem.getBoundingClientRect().width + 12
      if (stride <= 0) return
      const idx = Math.round(el.scrollLeft / stride)
      el.scrollTo({ left: Math.max(0, idx * stride), behavior: 'smooth' })
    }

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return
      active = true
      dragging = false
      moved = false
      startX = e.clientX
      scrollStart = el.scrollLeft
    }

    const onPointerMove = (e: PointerEvent) => {
      if (!active) return
      const dx = e.clientX - startX
      if (!dragging && Math.abs(dx) > 5) {
        dragging = true
        moved = true
        el.setPointerCapture(e.pointerId)
        el.style.scrollSnapType = 'none'
        el.style.cursor = 'grabbing'
        el.style.userSelect = 'none'
      }
      if (dragging) {
        e.preventDefault()
        el.scrollLeft = scrollStart - dx
      }
    }

    const onPointerUp = () => {
      if (!active) return
      active = false
      if (dragging) {
        dragging = false
        el.style.cursor = 'grab'
        el.style.userSelect = ''
        el.style.scrollSnapType = 'x mandatory'
        snapToNearest()
      }
    }

    const onClick = (e: MouseEvent) => {
      if (moved) { e.preventDefault(); e.stopPropagation(); moved = false }
    }

    el.addEventListener('pointerdown', onPointerDown)
    el.addEventListener('pointermove', onPointerMove)
    el.addEventListener('pointerup', onPointerUp)
    el.addEventListener('pointercancel', onPointerUp)
    el.addEventListener('click', onClick, true)

    return () => {
      el.removeEventListener('pointerdown', onPointerDown)
      el.removeEventListener('pointermove', onPointerMove)
      el.removeEventListener('pointerup', onPointerUp)
      el.removeEventListener('pointercancel', onPointerUp)
      el.removeEventListener('click', onClick, true)
    }
  }, [])

  return (
    <div
      ref={ref}
      className="flex gap-3 overflow-x-auto snap-x snap-mandatory [&::-webkit-scrollbar]:hidden"
      style={{
        scrollbarWidth: 'none',
        WebkitOverflowScrolling: 'touch',
        touchAction: 'pan-x pinch-zoom',
        overscrollBehaviorX: 'contain',
        paddingBottom: '12px',
        cursor: 'grab',
      }}
    >
      {children}
    </div>
  )
}

/* ── Loading Skeleton ── */
const LoadingSkeleton = () => (
  <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-8 animate-pulse">
    <div className="h-4 w-96 bg-[#f2f2f2] rounded mb-4" />
    <div className="h-8 w-[60%] bg-[#f2f2f2] rounded mb-6" />
    <div className="flex gap-4 mb-8">
      <div className="w-[300px] h-[380px] bg-[#f2f2f2] rounded-2xl flex-shrink-0" />
      <div className="w-[260px] h-[380px] bg-[#f2f2f2] rounded-2xl flex-shrink-0" />
      <div className="w-[260px] h-[380px] bg-[#f2f2f2] rounded-2xl flex-shrink-0" />
    </div>
    <div className="flex gap-8">
      <div className="flex-1 flex flex-col gap-6">
        <div className="h-20 w-full bg-[#f2f2f2] rounded-xl" />
        <div className="h-4 w-full bg-[#f2f2f2] rounded" />
      </div>
      <div className="hidden lg:block w-[380px] flex-shrink-0">
        <div className="h-[400px] bg-[#f2f2f2] rounded-2xl" />
      </div>
    </div>
  </div>
)

/* ── Unit Card for the carousel ── */
const UnitCard = ({ property }: { property: IProperty }) => (
  <Link
    href={`/imovel/${property.id}`}
    className="flex flex-col w-full sm:min-w-[260px] sm:w-[260px] h-[420px] flex-shrink-0 group cursor-pointer rounded-2xl overflow-hidden border border-[#d8d8d8]"
  >
    {/* Image — fills upper portion */}
    <div className="relative h-[55%] flex-shrink-0 overflow-hidden">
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
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-all duration-200 translate-y-2 group-hover:translate-y-0 z-10">
        <PropertyHoverActions property={property} />
      </div>
    </div>
    {/* Info — fills remaining space */}
    <div className="flex flex-col justify-between flex-1 p-4">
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
        <div className="flex flex-col">
          <span className="font-manrope text-[10px] text-[#808080]">{SALE_LABEL}</span>
          <span className="font-manrope font-bold text-sm text-[#1a1a1a]">{salePriceValue(property)}</span>
        </div>
        {hasRent(property) && (
          <div className="flex flex-col">
            <span className="font-manrope text-[10px] text-[#808080]">{RENT_LABEL}</span>
            <span className="font-manrope font-bold text-sm text-[#1a1a1a]">{rentPriceValue(property)}</span>
          </div>
        )}
      </div>
    </div>
  </Link>
)

/* ── Share handler ── */
const handleShare = async (project: IProject) => {
  const url = window.location.href
  // Sem preço numérico → "Sob consulta" também no texto compartilhado.
  const text = `${project.name} - A partir de ${
    hasPriceValue(project.startingPrice) ? project.startingPrice : ON_REQUEST
  }`
  if (navigator.share) {
    try {
      await navigator.share({ title: project.name, text, url })
    } catch { /* cancelled */ }
  } else {
    await navigator.clipboard.writeText(url)
  }
}

export const ProjectDetailsPage = () => {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [project, setProject] = useState<IProject | null>(null)
  const [loading, setLoading] = useState(true)
  const desktopScrollRef = useRef<HTMLDivElement>(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(true)

  useEffect(() => {
    if (!id) return
    const found = MOCK_PROJECTS.find((p) => p.id === id) ?? null
    setProject(found)
    setLoading(false)
  }, [id])

  // Resolve units
  const units: IProperty[] = useMemo(() => {
    if (!project) return []
    return project.unitIds
      .map((uid) => MOCK_PROPERTIES.find((p) => p.id === uid))
      .filter(Boolean) as IProperty[]
  }, [project])

  // Use first unit as representative for property sections
  const representativeUnit = units[0] ?? null

  // Desktop scroll controls
  const checkScroll = useCallback(() => {
    const el = desktopScrollRef.current
    if (!el) return
    setCanScrollLeft(el.scrollLeft > 4)
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4)
  }, [])

  useEffect(() => {
    const el = desktopScrollRef.current
    if (!el) return
    checkScroll()
    el.addEventListener('scroll', checkScroll, { passive: true })
    return () => el.removeEventListener('scroll', checkScroll)
  }, [checkScroll, units])

  const scroll = (direction: 'left' | 'right') => {
    const el = desktopScrollRef.current
    if (!el) return
    el.scrollBy({ left: direction === 'left' ? -300 : 300, behavior: 'smooth' })
  }

  if (loading) return <LoadingSkeleton />

  if (!project) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-8 flex flex-col items-center justify-center min-h-[400px] gap-4">
        <p className="font-manrope text-lg text-[#595959]">Projeto não encontrado.</p>
        <Link
          href="/busca"
          className="font-manrope text-sm font-medium text-[#298ee6] hover:underline"
        >
          Voltar para busca
        </Link>
      </div>
    )
  }

  const hasExclusivo = project.badges?.includes('Exclusivo')
  const hasLancamento = project.badges?.includes('Lançamento')

  const locationParts = project.location.split(',')
  const neighborhood = locationParts[0]?.trim() || ''
  const cityState = locationParts[1]?.trim() || ''
  const city = cityState.split('-')[0]?.trim() || project.location


  return (
    <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-6 sm:py-8 pb-40 sm:pb-8">
      {/* ═══ DESKTOP Header (hidden on mobile) ═══ */}
      <div className="hidden sm:block">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-1.5 mb-2 text-sm font-manrope flex-wrap">
          <Link href="/" className="text-[#808080] hover:text-[#298ee6] transition-colors">
            Início
          </Link>
          <ChevronRight12Regular className="text-[#d8d8d8] size-3" />
          <Link href="/busca" className="text-[#808080] hover:text-[#298ee6] transition-colors">
            Projetos
          </Link>
          <ChevronRight12Regular className="text-[#d8d8d8] size-3" />
          <Link
            href={`/busca?city=${encodeURIComponent(city)}`}
            className="text-[#808080] hover:text-[#298ee6] transition-colors"
          >
            {city}
          </Link>
          <ChevronRight12Regular className="text-[#d8d8d8] size-3" />
          <span className="text-[#1a1a1a] font-medium">{project.name}</span>
        </nav>

        {/* Tags row */}
        <div className="flex items-center gap-2 mb-2 flex-wrap">
          {hasExclusivo && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#404040] text-white text-xs font-semibold font-manrope">
              <ExclusivoIcon />
              Exclusivo
            </span>
          )}
          {hasLancamento && (
            <span className="inline-flex items-center px-3 py-1 rounded-lg bg-[#298ee6] text-white text-xs font-semibold font-manrope">
              Lançamento
            </span>
          )}
        </div>

        {/* Title + back + share */}
        <div className="flex items-center justify-between gap-4 mb-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => router.back()}
              className="flex items-center justify-center w-10 h-10 rounded-full border border-[#d8d8d8] text-[#1a1a1a] hover:bg-[#f2f2f2] transition-colors flex-shrink-0"
            >
              <BackIcon />
            </button>
            <h1 className="font-manrope text-2xl lg:text-[28px] font-bold text-[#1a1a1a] leading-tight truncate">
              {project.name}
              <span className="text-[#808080] font-normal text-xl lg:text-2xl ml-2">
                — {project.location}
              </span>
            </h1>
          </div>

          <button
            type="button"
            onClick={() => handleShare(project)}
            className="flex items-center justify-center w-10 h-10 rounded-full border border-[#d8d8d8] text-[#1a1a1a] hover:bg-[#f2f2f2] transition-colors flex-shrink-0"
          >
            <ShareIcon />
          </button>
        </div>

        {/* Navigation arrows */}
        <div className="flex items-center gap-2 justify-end mb-2">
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

      {/* ═══ MOBILE: back/share row + swipeable carousel ═══ */}
      <div className="sm:hidden">
        {/* Back + share buttons above carousel */}
        <div className="flex items-center justify-between mb-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="flex items-center justify-center w-10 h-10 rounded-full border border-[#d8d8d8] text-[#1a1a1a] hover:bg-[#f2f2f2] transition-colors"
          >
            <BackIcon />
          </button>
          <button
            type="button"
            onClick={() => handleShare(project)}
            className="flex items-center justify-center w-10 h-10 rounded-full border border-[#d8d8d8] text-[#1a1a1a] hover:bg-[#f2f2f2] transition-colors"
          >
            <ShareIcon />
          </button>
        </div>

        {/* DraggableCarousel — same as search listing */}
        <div className="-mx-4 px-4">
          <DraggableCarousel>
            <div className="flex-shrink-0 snap-start" style={{ width: '72vw', height: 360 }}>
              <div className="w-full h-full rounded-2xl overflow-hidden">
                <ProjectCard project={project} />
              </div>
            </div>
            {units.map((unit) => (
              <div key={unit.id} className="flex-shrink-0 snap-start overflow-hidden" style={{ width: '72vw', height: 360 }}>
                <UnitCard property={unit} />
              </div>
            ))}
            <div className="flex-shrink-0" style={{ width: '4vw' }} aria-hidden />
          </DraggableCarousel>
        </div>
      </div>

      {/* ═══ MOBILE: tags + title + location below carousel ═══ */}
      <div className="sm:hidden mt-4 mb-1">
        {/* Badges row */}
        <div className="flex items-center gap-2 flex-wrap mb-4">
          {hasExclusivo && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#404040] text-white text-xs font-semibold font-manrope">
              <ExclusivoIcon />Exclusivo
            </span>
          )}
          {hasLancamento && (
            <span className="inline-flex items-center px-3 py-1.5 rounded-full border border-[#d8d8d8] text-[#1a1a1a] text-xs font-semibold font-manrope">
              Lançamento
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FDEAE8] text-[#8B2818] text-xs font-semibold font-manrope">
            <EyeIcon />Muito visualizado
          </span>
        </div>

        {/* Project title */}
        <h1 className="font-manrope text-[15px] font-bold text-[#1a1a1a] leading-[1.4] mb-4">
          Condomínio {project.name}, {project.location}
        </h1>

        {/* Location card with map background — same as PropertyInfo */}
        <div
          className="relative w-full rounded-2xl overflow-hidden mb-4"
          style={{ height: '105px' }}
        >
          {/* Map background pattern */}
          <div className="absolute inset-0" style={{
            background: 'linear-gradient(135deg, #e8f0e4 0%, #dce8d8 25%, #f0f0e4 50%, #e4ecd0 75%, #f0ece4 100%)',
          }}>
            <svg className="absolute inset-0 w-full h-full opacity-60" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <pattern id="proj-streets" x="0" y="0" width="80" height="80" patternUnits="userSpaceOnUse">
                  <line x1="0" y1="40" x2="80" y2="40" stroke="#fff" strokeWidth="6" opacity="0.7" />
                  <line x1="40" y1="0" x2="40" y2="80" stroke="#fff" strokeWidth="4" opacity="0.5" />
                  <line x1="0" y1="20" x2="80" y2="20" stroke="#fff" strokeWidth="2" opacity="0.3" />
                  <line x1="20" y1="0" x2="20" y2="80" stroke="#fff" strokeWidth="2" opacity="0.3" />
                  <line x1="0" y1="60" x2="80" y2="60" stroke="#fff" strokeWidth="2" opacity="0.3" />
                  <line x1="60" y1="0" x2="60" y2="80" stroke="#fff" strokeWidth="2" opacity="0.3" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#proj-streets)" />
              <path d="M0,100 Q150,80 300,110 Q450,130 600,90" fill="none" stroke="#b8d4e8" strokeWidth="25" opacity="0.4" />
            </svg>
          </div>

          {/* Address card overlay */}
          <div className="absolute inset-0 z-10" style={{ padding: '16px 20px' }}>
            <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-sm h-full flex items-center px-5 gap-4">
              <div className="flex-shrink-0">
                <LocationPinIcon />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-manrope text-xs font-medium text-[#808080] uppercase tracking-wider mb-0.5">Localização</p>
                <p className="font-manrope text-sm font-semibold text-[#1a1a1a] leading-tight truncate">
                  {project.location}
                </p>
              </div>
              <div className="flex-shrink-0 text-[#c0c0c0]">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path d="M8.47 4.22a.75.75 0 0 0 0 1.06L15.19 12l-6.72 6.72a.75.75 0 1 0 1.06 1.06l7.25-7.25a.75.75 0 0 0 0-1.06L9.53 4.22a.75.75 0 0 0-1.06 0Z" fill="currentColor" />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ═══ DESKTOP: Project Card (fixed) + Units Carousel (aligned) ═══ */}
      <div className="hidden sm:flex gap-4 mb-8 items-start">
        {/* Project card — fixed, does not scroll */}
        <div className="w-[300px] flex-shrink-0 h-[420px]">
          <div className="w-full h-full rounded-2xl overflow-hidden">
            <ProjectCard project={project} />
          </div>
        </div>

        {/* Units area — scrollable, aligned with project card */}
        <div className="flex-1 min-w-0">
          <div
            ref={desktopScrollRef}
            className="flex gap-4 overflow-x-auto scrollbar-hide pb-2"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {units.map((unit) => (
              <UnitCard key={unit.id} property={unit} />
            ))}
          </div>
        </div>
      </div>

      {/* ═══ Main content + sidebar ═══ */}
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Left column — main content */}
        <div className="flex-1 flex flex-col gap-5 min-w-0">
          {/* Description */}
          {representativeUnit?.description && (
            <>
              <PropertyDescription description={representativeUnit.description} />
              <hr className="border-[#f2f2f2]" />
            </>
          )}

          {/* Características do condomínio (only condo features, no property features) */}
          {representativeUnit && (
            <>
              <PropertyFeatures
                amenities={representativeUnit.amenities}
                propertyType={representativeUnit.type}
                condoOnly
              />
              <hr className="border-[#f2f2f2]" />
            </>
          )}

          {/* Neighborhood */}
          <NeighborhoodSection
            neighborhood={neighborhood}
            city={city}
          />
        </div>

        {/* Right column — sidebar (desktop only; mobile uses MobilePropertyCTA) */}
        <div className="hidden lg:block w-full lg:w-[380px] flex-shrink-0">
          <div className="lg:sticky lg:top-24 flex flex-col gap-6">
            <ScheduleVisitCard />
            <AgentContactCard
              product={project.name}
              isAbc={isAbcLocation({ city, badges: project.badges })}
            />
          </div>
        </div>
      </div>

      {/* Lya floating bar — desktop only (mobile has Lya inside MobilePropertyCTA) */}
      <div className="hidden lg:block">
        <LyaFloatingBar />
      </div>

      {/* Mobile fixed CTA bar + Lya bar + bottom sheets */}
      {representativeUnit && <MobilePropertyCTA property={representativeUnit} />}
    </div>
  )
}
