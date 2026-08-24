'use client'

import type { IProperty } from '@/domain/models'
import { MOCK_PROJECTS, MOCK_PROPERTIES } from '@/infra/mocks'
import { Footer, Pagination } from '@/presentation/components'
import { LyaFloatingBar } from '@/presentation/components/LyaFloatingBar/LyaFloatingBar'
import { Navbar } from '@/presentation/components/Navbar'
import { usePropertyActions } from '@/presentation/contexts/PropertyActionsContext'
import { usePropertySearch } from '@/presentation/hooks/usePropertySearch'
import type { ChatSuggestionContext } from '@/presentation/utils/chatSuggestion'
import {
  ArrowUp24Regular,
  ChevronRight12Regular,
  Map20Filled,
  Map20Regular,
} from '@fluentui/react-icons'
import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ProjectCard,
  PropertyMapView,
  SearchFilterBar,
  SearchFilterDrawer,
  SearchPropertyCard,
  SimulatedMapView,
} from './components'

/* ─── Draggable Carousel (Pointer Events API — handles mouse, touch, pen uniformly) ─── */
const DraggableCarousel = ({ children }: { children: React.ReactNode }) => {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    // Always start scrolled to the first item (ProjectCard/capa)
    el.scrollLeft = 0

    let active = false
    let dragging = false
    let startX = 0
    let scrollStart = 0
    let moved = false

    /** Snap to nearest item after a drag ends */
    const snapToNearest = () => {
      const firstItem = el.firstElementChild as HTMLElement | null
      if (!firstItem) return
      const stride = firstItem.getBoundingClientRect().width + 12 // item width + gap-3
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
        // Capture pointer so events keep firing even outside the element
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

    // Suppress click-through after a drag
    const onClick = (e: MouseEvent) => {
      if (moved) {
        e.preventDefault()
        e.stopPropagation()
        moved = false
      }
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

/* ─── Skeleton Card ─── */
const SkeletonCard = () => (
  <div className="flex flex-col gap-3 animate-pulse">
    <div className="aspect-square rounded-2xl bg-[#f2f2f2]" />
    <div className="flex flex-col gap-1.5">
      <div className="h-5 w-3/4 rounded bg-[#f2f2f2]" />
      <div className="h-4 w-1/2 rounded bg-[#f2f2f2]" />
    </div>
    <div className="flex gap-4">
      <div className="h-4 w-12 rounded bg-[#f2f2f2]" />
      <div className="h-4 w-8 rounded bg-[#f2f2f2]" />
      <div className="h-4 w-8 rounded bg-[#f2f2f2]" />
      <div className="h-4 w-8 rounded bg-[#f2f2f2]" />
    </div>
    <div className="flex gap-4">
      <div className="flex-1 h-10 rounded bg-[#f2f2f2]" />
      <div className="flex-1 h-10 rounded bg-[#f2f2f2]" />
    </div>
  </div>
)

/* ─── Helper: resolve unit IDs to IProperty[] ─── */
function getUnitsForProject(unitIds: string[]): IProperty[] {
  return unitIds
    .map((id) => MOCK_PROPERTIES.find((p) => p.id === id))
    .filter((p): p is IProperty => p != null)
}

/* ─── Main ─── */
export const SearchResultsPage = () => {
  const {
    properties,
    mapProperties,
    total,
    totalPages,
    page,
    loading,
    filters,
    updateFilter,
    updateFilters,
    clearFilters,
    goToPage,
  } = usePropertySearch()

  const { discardIds } = usePropertyActions()

  // Sugestão contextual da Gaby/May — bairro/preço filtrados, categoria
  // Prontos ou ausência de resultados. Debounce de troca fica no LyaFloatingBar.
  const suggestionContext = useMemo<ChatSuggestionContext>(() => {
    if (!loading && total === 0) return { type: 'no-results' }
    if (filters.neighborhood) {
      return {
        type: 'neighborhood',
        neighborhood: filters.neighborhood,
        maxPrice: filters.maxPrice,
      }
    }
    if (filters.category === 'prontos') return { type: 'prontos' }
    return { type: 'default' }
  }, [loading, total, filters.neighborhood, filters.maxPrice, filters.category])

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<'imoveis' | 'projetos'>('imoveis')
  const [showMap, setShowMap] = useState(false)

  // Show scroll-to-top button only after scrolling ~600px (≈2 card heights)
  const [showScrollTop, setShowScrollTop] = useState(false)
  useEffect(() => {
    const THRESHOLD = 600
    const onScroll = () => setShowScrollTop(window.scrollY > THRESHOLD)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Filter out discarded properties from search results
  const visibleProperties = useMemo(
    () => properties.filter((p) => !discardIds.has(p.id)),
    [properties, discardIds],
  )

  // Mapa: TODOS os que casam o filtro (não só a página) — cai na página se o
  // fetch completo ainda não voltou.
  const mapVisible = useMemo(() => {
    const base = mapProperties.length > 0 ? mapProperties : properties
    return base.filter((p) => !discardIds.has(p.id))
  }, [mapProperties, properties, discardIds])

  const projects = MOCK_PROJECTS

  /* Map data for projects tab — convert projects to pseudo-properties for the map */
  const projectMapData = useMemo(
    () =>
      projects
        .filter((p) => p.latitude && p.longitude)
        .map((p) => ({
          id: p.id,
          code: p.id.toUpperCase().replace('-', ''),
          title: p.name,
          location: p.location,
          address: '',
          neighborhood: '',
          city: '',
          state: '',
          image: p.logoImage,
          images: [],
          area: 0,
          bedrooms: 0,
          bathrooms: 0,
          parking: 0,
          salePrice: p.startingPrice,
          rentPrice: '',
          badges: p.badges,
          type: 'apartamento' as const,
          purpose: ['comprar' as const],
          description: '',
          amenities: [],
          agentId: '',
          createdAt: '',
          latitude: p.latitude,
          longitude: p.longitude,
        })),
    [projects],
  )

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  /* ─── Render: Projetos tab content ─── */
  const renderProjectsContent = () => {
    if (showMap) {
      /* Projetos + Mapa: only project cards (no units) in 2 cols + map */
      return (
        <div className="flex gap-6">
          <div className="w-1/2 shrink-0">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-[23px] gap-y-8 auto-rows-[364px]">
              {projects.map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </div>
          </div>
          <div className="w-1/2 sticky top-[80px] h-[calc(100vh-96px)] shrink-0">
            <SimulatedMapView properties={projectMapData} />
          </div>
        </div>
      )
    }

    /* Projetos sem mapa */
    return (
      <div className="flex flex-col gap-y-8">
        {projects.map((project) => {
          const allUnits = getUnitsForProject(project.unitIds)
          const desktopUnits = allUnits.slice(0, 3)
          return (
            <div key={project.id} className="overflow-hidden">
              {/* ── Desktop: 4-col grid — ProjectCard + up to 3 units ── */}
              <div className="hidden sm:grid sm:grid-cols-4 gap-x-[23px] gap-y-6">
                <div className="h-full min-h-[364px]">
                  <ProjectCard project={project} />
                </div>
                {desktopUnits.map((unit) => (
                  <SearchPropertyCard key={unit.id} property={unit} />
                ))}
              </div>

              {/* ── Mobile: horizontal snap carousel — ProjectCard first, then units ── */}
              <div className="sm:hidden overflow-hidden">
                <DraggableCarousel>
                  {/* 1st item — ProjectCard (capa do projeto) */}
                  <div
                    className="flex-shrink-0 snap-start"
                    style={{ width: '72vw' }}
                  >
                    <ProjectCard project={project} />
                  </div>

                  {/* Subsequent items — units of this project */}
                  {allUnits.map((unit) => (
                    <div
                      key={unit.id}
                      className="flex-shrink-0 snap-start overflow-hidden"
                      style={{ width: '72vw' }}
                    >
                      <SearchPropertyCard property={unit} />
                    </div>
                  ))}

                  {/* trailing spacer so last card doesn't snap against right edge */}
                  <div
                    className="flex-shrink-0"
                    style={{ width: '4vw' }}
                    aria-hidden
                  />
                </DraggableCarousel>
              </div>
            </div>
          )
        })}
      </div>
    )
  }

  /* ─── Render: Imóveis tab content ─── */
  const renderImoveisContent = () => {
    if (showMap) {
      return (
        <div className="flex gap-6">
          <div className="w-1/2 shrink-0">
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-[23px] gap-y-8">
                {Array.from({ length: 4 }).map((_, i) => (
                  <SkeletonCard key={i} />
                ))}
              </div>
            ) : visibleProperties.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 gap-4">
                <span className="text-lg font-semibold text-[#1a1a1a]">
                  Nenhum imóvel encontrado
                </span>
                <span className="text-sm text-[#808080]">
                  Tente ajustar seus filtros para encontrar mais resultados.
                </span>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="px-6 py-3 rounded-xl text-white text-sm font-semibold transition-colors"
                  style={{ backgroundColor: '#298ee6' }}
                >
                  Limpar filtros
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-[23px] gap-y-8">
                  {visibleProperties.map((property) => (
                    <SearchPropertyCard key={property.id} property={property} />
                  ))}
                </div>
                {totalPages > 1 && !loading && (
                  <div className="flex justify-center mt-12">
                    <Pagination
                      currentPage={page}
                      totalPages={totalPages}
                      onChange={goToPage}
                    />
                  </div>
                )}
              </>
            )}
          </div>
          <div className="w-1/2 sticky top-[80px] h-[calc(100vh-160px)] shrink-0">
            <PropertyMapView properties={mapVisible} />
          </div>
        </div>
      )
    }

    /* Imóveis sem mapa — grid 4 colunas */
    return (
      <>
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-x-4 sm:gap-x-8 gap-y-8">
            {Array.from({ length: 8 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : visibleProperties.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <span className="text-lg font-semibold text-[#1a1a1a]">
              Nenhum imóvel encontrado
            </span>
            <span className="text-sm text-[#808080]">
              Tente ajustar seus filtros para encontrar mais resultados.
            </span>
            <button
              type="button"
              onClick={clearFilters}
              className="px-6 py-3 rounded-xl text-white text-sm font-semibold transition-colors"
              style={{ backgroundColor: '#298ee6' }}
            >
              Limpar filtros
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-x-4 sm:gap-x-8 gap-y-8">
            {visibleProperties.map((property) => (
              <SearchPropertyCard key={property.id} property={property} />
            ))}
          </div>
        )}

        {totalPages > 1 && !loading && (
          <div className="flex justify-center mt-12">
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              onChange={goToPage}
            />
          </div>
        )}
      </>
    )
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Sticky Header */}
      <Navbar />

      {/* Page content */}
      <main className="max-w-[2000px] mx-auto px-4 sm:px-6 lg:px-8 pb-28">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-1.5 font-manrope font-medium text-xs leading-4 text-[#808080] py-4">
          <Link href="/" className="hover:text-[#298ee6] transition-colors">
            Início
          </Link>
          <ChevronRight12Regular className="size-3" />
          <span>Imóveis</span>
          <ChevronRight12Regular className="size-3" />
          <span className="text-[#1a1a1a]">Imóveis para comprar e alugar</span>
        </nav>

        {/* Filter bar — congela junto com o header ao rolar (sticky) */}
        <div className="sticky top-16 lg:top-[72px] z-30 bg-white pt-1 pb-4">
          <SearchFilterBar
            filters={filters}
            onUpdateFilter={updateFilter}
            onOpenDrawer={() => setDrawerOpen(true)}
          />
        </div>

        {/* Results header — mobile: tabs+map in row 1, count in row 2 / desktop: count+tabs left, map right */}

        {/* ── Mobile layout ── */}
        <div className="sm:hidden flex flex-col gap-2 mb-4">
          {/* Row 1: contador + botão de mapa (toggle Imóveis/Projetos removido —
              só faz sentido com visualização por projeto, que está fora do MVP) */}
          <div className="flex items-center gap-2">
            <span className="font-manrope font-bold text-base leading-6 tracking-[-0.4px] text-[#1a1a1a]">
              {`${total} ${total === 1 ? 'imóvel encontrado' : 'imóveis encontrados'}`}
            </span>

            {/* Exibir mapa */}
            <button
              type="button"
              onClick={() => setShowMap((v) => !v)}
              aria-pressed={showMap}
              aria-label={showMap ? 'Ocultar mapa' : 'Exibir mapa'}
              className={`ml-auto flex items-center gap-1.5 rounded-full border px-3 py-[9px] font-manrope text-sm font-semibold transition-all ${
                showMap
                  ? 'border-[#298ee6] bg-[#298ee6] text-white'
                  : 'border-[#e8e8e8] bg-white text-[#1a1a1a]'
              }`}
            >
              {showMap ? (
                <Map20Filled className="size-5" />
              ) : (
                <Map20Regular className="size-5" />
              )}
              {showMap ? 'Ocultar' : 'Mapa'}
            </button>
          </div>
        </div>

        {/* ── Desktop layout ── */}
        <div className="hidden sm:flex sm:flex-row sm:items-center sm:justify-between mb-6">
          <div className="flex items-center gap-3">
            <span className="font-manrope font-bold text-xl leading-7 tracking-[-0.6px] text-[#1a1a1a] whitespace-nowrap">
              {`${total} ${total === 1 ? 'imóvel encontrado' : 'imóveis encontrados'}`}
            </span>
            {/* toggle Imóveis/Projetos removido (Projetos fora do MVP) */}
          </div>

          {/* Exibir mapa */}
          <button
            type="button"
            onClick={() => setShowMap((v) => !v)}
            aria-pressed={showMap}
            className={`flex items-center gap-1.5 rounded-full border px-4 py-[9px] font-manrope text-sm font-semibold transition-all ${
              showMap
                ? 'border-[#298ee6] bg-[#298ee6] text-white'
                : 'border-[#e8e8e8] bg-white text-[#1a1a1a] hover:border-[#298ee6] hover:text-[#298ee6]'
            }`}
          >
            {showMap ? (
              <Map20Filled className="size-5" />
            ) : (
              <Map20Regular className="size-5" />
            )}
            {showMap ? 'Ocultar mapa' : 'Exibir mapa'}
          </button>
        </div>

        {/* Content — conditional on active tab */}

        {/* Mobile: mapa real — deixa folga p/ a barra flutuante da Lya */}
        {showMap && (
          <div
            className="sm:hidden w-full overflow-hidden"
            style={{ height: 'calc(100dvh - 300px)', minHeight: 360 }}
          >
            <PropertyMapView properties={mapVisible} />
          </div>
        )}

        {/* Desktop always + mobile list (hidden on mobile when map is active) */}
        <div className={showMap ? 'hidden sm:block' : ''}>
          {activeTab === 'projetos'
            ? renderProjectsContent()
            : renderImoveisContent()}
        </div>
      </main>

      <Footer />

      {/* Scroll to top — appears after ~600px scroll, positioned above Lya bar on mobile */}
      <button
        type="button"
        onClick={scrollToTop}
        aria-label="Voltar ao topo"
        className={`fixed bottom-20 sm:bottom-6 right-4 sm:right-6 z-30 flex items-center justify-center size-10 rounded-full bg-white shadow-[0px_2px_8px_rgba(0,0,0,0.12)] hover:shadow-[0px_4px_16px_rgba(0,0,0,0.16)] transition-all duration-300 ${
          showScrollTop
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
      >
        <ArrowUp24Regular className="size-5 text-[#1a1a1a]" />
      </button>

      {/* Lya floating bar */}
      <LyaFloatingBar suggestionContext={suggestionContext} />

      {/* Filter drawer */}
      <SearchFilterDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        filters={filters}
        total={visibleProperties.length}
        onApply={updateFilters}
        onClear={clearFilters}
      />
    </div>
  )
}
