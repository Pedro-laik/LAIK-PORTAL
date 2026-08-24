'use client'

import { useState, useRef, useEffect } from 'react'
import {
  ChevronDown16Regular,
  Options24Regular,
} from '@fluentui/react-icons'

/**
 * Hook: pointer-based drag-to-scroll (works on both touch and mouse).
 * Uses setPointerCapture so the drag stays tracked even outside the element.
 * Prevents button clicks when the user was dragging (swipe ≠ tap).
 */
function useDragScroll(ref: React.RefObject<HTMLDivElement | null>) {
  const isDragging = useRef(false)
  const startX = useRef(0)
  const scrollStart = useRef(0)
  const hasMoved = useRef(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    const onPointerDown = (e: PointerEvent) => {
      // Only primary button / single touch
      if (e.button !== 0) return
      isDragging.current = true
      hasMoved.current = false
      startX.current = e.clientX
      scrollStart.current = el.scrollLeft
      // NOTE: do NOT call setPointerCapture here.
      // Capturing immediately redirects pointerup to the container, which
      // prevents the browser from firing a click on the child button that
      // was tapped. We only capture once we confirm real horizontal movement.
      el.style.userSelect = 'none'
    }

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging.current) return
      const dx = e.clientX - startX.current
      if (Math.abs(dx) > 4) {
        if (!hasMoved.current) {
          // Confirmed drag — now capture so the drag stays tracked
          el.setPointerCapture(e.pointerId)
          el.style.cursor = 'grabbing'
        }
        hasMoved.current = true
        // Prevent vertical page scroll while dragging horizontally
        e.preventDefault()
      }
      if (hasMoved.current) {
        el.scrollLeft = scrollStart.current - dx
      }
    }

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging.current) return
      isDragging.current = false
      if (hasMoved.current) {
        el.releasePointerCapture(e.pointerId)
      }
      el.style.cursor = ''
      el.style.userSelect = ''
    }

    // Suppress click on children when the user was swiping (not tapping)
    const onClick = (e: MouseEvent) => {
      if (hasMoved.current) {
        e.preventDefault()
        e.stopPropagation()
        hasMoved.current = false
      }
    }

    el.addEventListener('pointerdown', onPointerDown)
    el.addEventListener('pointermove', onPointerMove, { passive: false })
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
  }, [ref])
}
import type { IPropertyFilter, PropertyCategory } from '@/domain/models'
import { FilterDropdownCard } from '@/presentation/components/FilterDropdownCard'
import {
  PRICE_MAP,
  PRICE_OPTIONS as PRICE_RANGE_OPTIONS,
} from '@/presentation/config/priceRanges'
import {
  INTEREST_OPTIONS,
  categoryParamFor,
} from '@/presentation/config/searchInterest'
import { useNeighborhoods } from '@/presentation/hooks/useNeighborhoods'
import { getTenantConfig } from '@/infra/config/tenant'

interface SearchFilterBarProps {
  filters: IPropertyFilter
  onUpdateFilter: (key: string, value: string | number | undefined | null) => void
  onOpenDrawer: () => void
}

// "Interesse": mesmas opções do hero (Breve lançamento · Lançamentos · Em obras ·
// Prontos). As pendentes de critério aparecem sem filtrar — ver searchInterest.ts.
const CATEGORY_OPTIONS = INTEREST_OPTIONS

const REGION_OPTIONS = [
  { label: 'São Paulo', value: 'sao-paulo' },
  { label: 'ABC Paulista', value: 'abc' },
]

// Faixas de preço: fonte única em presentation/config/priceRanges.ts (as mesmas
// do hero da home).
const PRICE_OPTIONS = PRICE_RANGE_OPTIONS

const BEDROOM_OPTIONS = [
  { label: '1 quarto', value: '1' },
  { label: '2 quartos', value: '2' },
  { label: '3 quartos', value: '3' },
  { label: '4 quartos', value: '4' },
  { label: '5 quartos (ou mais)', value: '5' },
]

const PARKING_OPTIONS = [
  { label: '1 vaga', value: '1' },
  { label: '2 vagas', value: '2' },
  { label: '3 vagas', value: '3' },
  { label: '4 vagas', value: '4' },
  { label: '5 vagas (ou mais)', value: '5' },
]

// Bairros: vêm do catálogo real via useNeighborhoods() dentro do componente
// (antes era lista fixa, com bairro sem nenhum imóvel — Ipiranga, Mooca,
// (antes era lista fixa, com bairro sem nenhum imóvel — Ipiranga, Mooca,
// Morumbi, Vila Olímpia).

type DropdownKey = 'category' | 'region' | 'neighborhood' | 'price' | 'bedrooms' | 'parking'

interface ClearableFilterButtonProps {
  label: string
  value: string
  onClick: () => void
  isOpen: boolean
  onClear?: () => void
  hasValue?: boolean
}

/* ─── Desktop filter button (tall, two-line) ─── */
const FilterButton = ({ label, value, onClick, isOpen, onClear, hasValue }: ClearableFilterButtonProps) => (
  <button
    type="button"
    onClick={onClick}
    className={`flex items-center gap-2 rounded-[16px] border bg-white px-4 py-2 h-14 w-full min-w-0 overflow-clip hover:border-[#298ee6] transition-colors ${
      isOpen ? 'border-[#298ee6]' : 'border-[#d8d8d8]'
    }`}
  >
    <div className="flex flex-col items-start flex-1 min-w-0 justify-center">
      <span className="text-xs font-medium text-[#808080] font-manrope leading-4">
        {label}
      </span>
      <span className={`text-base font-medium font-manrope truncate max-w-full leading-6 tracking-[-0.4px] ${
        value === 'Selecionar...' ? 'text-[#b8b8b8]' : 'text-[#1a1a1a]'
      }`}>
        {value}
      </span>
    </div>
    {hasValue && onClear ? (
      <span
        role="button"
        tabIndex={0}
        onClick={(e) => { e.stopPropagation(); onClear() }}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.stopPropagation(); onClear?.() } }}
        className="w-6 h-6 rounded-full bg-[#f2f2f2] flex items-center justify-center text-[#595959] hover:bg-[#e0e0e0] flex-shrink-0 transition-colors"
      >
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
          <path d="M1 1L9 9M9 1L1 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </span>
    ) : (
      <ChevronDown16Regular
        className={`w-6 h-6 text-[#808080] flex-shrink-0 transition-transform ${
          isOpen ? 'rotate-180' : ''
        }`}
      />
    )}
  </button>
)

/* ─── Mobile filter pill (two-line, 56px height per Figma specs) ─── */
const MobileFilterPill = ({ label, value, onClick, hasValue, onClear }: ClearableFilterButtonProps) => (
  <button
    type="button"
    onClick={onClick}
    style={{ height: 56 }}
    className={`flex items-center gap-2 rounded-[16px] border bg-white px-4 py-2 whitespace-nowrap shrink-0 transition-colors ${
      hasValue ? 'border-[#298ee6]' : 'border-[#d8d8d8]'
    }`}
  >
    <div className="flex flex-col items-start">
      <span className="text-[11px] font-medium text-[#808080] font-manrope leading-4">
        {label}
      </span>
      <span className={`text-sm font-medium font-manrope leading-5 ${
        value === 'Selecionar...' ? 'text-[#b8b8b8]' : 'text-[#1a1a1a]'
      }`}>
        {value}
      </span>
    </div>
    {hasValue && onClear ? (
      <span
        role="button"
        tabIndex={0}
        onClick={(e) => { e.stopPropagation(); onClear() }}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.stopPropagation(); onClear?.() } }}
        className="w-5 h-5 rounded-full bg-[#f2f2f2] flex items-center justify-center text-[#595959] shrink-0"
      >
        <svg width="8" height="8" viewBox="0 0 10 10" fill="none">
          <path d="M1 1L9 9M9 1L1 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </span>
    ) : (
      <ChevronDown16Regular className="w-5 h-5 text-[#808080] shrink-0" />
    )}
  </button>
)

export const SearchFilterBar = ({
  filters,
  onUpdateFilter,
  onOpenDrawer,
}: SearchFilterBarProps) => {
  const [openDropdown, setOpenDropdown] = useState<DropdownKey | null>(null)
  const pillsScrollRef = useRef<HTMLDivElement>(null)
  useDragScroll(pillsScrollRef)
  // Bairros do catálogo real (não mais lista fixa) — ver useNeighborhoods.
  const { options: NEIGHBORHOOD_OPTIONS } = useNeighborhoods()

  const [tempCategory, setTempCategory] = useState<string[]>(
    filters.category ? [filters.category] : [],
  )
  const [tempRegion, setTempRegion] = useState<string[]>(
    filters.region ? [filters.region] : [],
  )
  const [tempNeighborhood, setTempNeighborhood] = useState<string[]>(
    filters.neighborhood ? [filters.neighborhood] : [],
  )
  const [tempPrice, setTempPrice] = useState<string[]>([])
  const [tempBedrooms, setTempBedrooms] = useState<string[]>(
    filters.bedrooms ? [String(filters.bedrooms)] : [],
  )
  const [tempParking, setTempParking] = useState<string[]>(
    filters.parking ? [String(filters.parking)] : [],
  )

  const toggleDropdown = (key: DropdownKey) => {
    if (openDropdown === key) {
      setOpenDropdown(null)
    } else {
      if (key === 'category') setTempCategory(filters.category ? [filters.category] : [])
      if (key === 'region') setTempRegion(filters.region ? [filters.region] : [])
      if (key === 'neighborhood') setTempNeighborhood(filters.neighborhood ? [filters.neighborhood] : [])
      if (key === 'bedrooms') setTempBedrooms(filters.bedrooms ? [String(filters.bedrooms)] : [])
      if (key === 'parking') setTempParking(filters.parking ? [String(filters.parking)] : [])
      setOpenDropdown(key)
    }
  }

  const toggleOption = (setter: React.Dispatch<React.SetStateAction<string[]>>, value: string) => {
    setter((prev) =>
      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value],
    )
  }

  // Derive display values
  const categoryDisplay = filters.category
    ? CATEGORY_OPTIONS.find((o) => o.value === filters.category)?.label ?? 'Selecionar...'
    : 'Selecionar...'

  const regionDisplay = filters.region
    ? REGION_OPTIONS.find((o) => o.value === filters.region)?.label ?? 'Selecionar...'
    : 'Selecionar...'

  const neighborhoodDisplay = filters.neighborhood || 'Selecionar...'

  const priceDisplay = (() => {
    if (filters.minPrice || filters.maxPrice) {
      for (const [key, range] of Object.entries(PRICE_MAP)) {
        if (filters.minPrice === range.min && filters.maxPrice === range.max) {
          return PRICE_OPTIONS.find((o) => o.value === key)?.label ?? 'Selecionar...'
        }
      }
      return 'Personalizado'
    }
    return 'Selecionar...'
  })()

  const bedroomsDisplay = filters.bedrooms
    ? BEDROOM_OPTIONS.find((o) => o.value === String(filters.bedrooms))?.label ?? 'Selecionar...'
    : 'Selecionar...'

  const parkingDisplay = filters.parking
    ? PARKING_OPTIONS.find((o) => o.value === String(filters.parking))?.label ?? 'Selecionar...'
    : 'Selecionar...'

  /* Shared dropdown configs for both desktop and mobile */
  const { tenant } = getTenantConfig()
  const isProntos = tenant === 'prontos'

  const dropdownConfigs: { key: DropdownKey; label: string; display: string; hasValue: boolean; onClear: () => void }[] = [
    ...(isProntos
      ? [
          {
            key: 'region' as DropdownKey,
            label: 'Região',
            display: regionDisplay,
            hasValue: !!filters.region,
            onClear: () => onUpdateFilter('region', undefined),
          },
        ]
      : [
          {
            key: 'category' as DropdownKey,
            label: 'Tipo',
            display: categoryDisplay,
            hasValue: !!filters.category,
            onClear: () => onUpdateFilter('category', undefined),
          },
        ]),
    {
      key: 'neighborhood',
      label: 'Bairro',
      display: neighborhoodDisplay,
      hasValue: !!filters.neighborhood,
      onClear: () => onUpdateFilter('neighborhood', undefined),
    },
    {
      key: 'price',
      label: 'Preço',
      display: priceDisplay,
      hasValue: !!(filters.minPrice || filters.maxPrice),
      onClear: () => { onUpdateFilter('minPrice', undefined); onUpdateFilter('maxPrice', undefined) },
    },
    {
      key: 'bedrooms',
      label: 'Quartos',
      display: bedroomsDisplay,
      hasValue: !!filters.bedrooms,
      onClear: () => onUpdateFilter('bedrooms', undefined),
    },
    {
      key: 'parking',
      label: 'Vagas',
      display: parkingDisplay,
      hasValue: !!filters.parking,
      onClear: () => onUpdateFilter('parking', undefined),
    },
  ]

  const getDropdownProps = (key: DropdownKey) => {
    const optionsMap: Record<DropdownKey, { options: { value: string; label: string }[]; selected: string[]; setSelected: React.Dispatch<React.SetStateAction<string[]>> }> = {
      category: { options: CATEGORY_OPTIONS, selected: tempCategory, setSelected: setTempCategory },
      region: { options: REGION_OPTIONS, selected: tempRegion, setSelected: setTempRegion },
      neighborhood: { options: NEIGHBORHOOD_OPTIONS, selected: tempNeighborhood, setSelected: setTempNeighborhood },
      price: { options: PRICE_OPTIONS, selected: tempPrice, setSelected: setTempPrice },
      bedrooms: { options: BEDROOM_OPTIONS, selected: tempBedrooms, setSelected: setTempBedrooms },
      parking: { options: PARKING_OPTIONS, selected: tempParking, setSelected: setTempParking },
    }
    const cfg = optionsMap[key]
    // Single-select: aplica o valor escolhido na hora (sem "Aplicar"). Resolve o
    // "filtro não funciona" — clicou, filtrou.
    const applyValue = (v?: string) => {
      if (key === 'category') {
        // Opção pendente (breve/obras) → não filtra ainda (combinado c/ o Ygor).
        onUpdateFilter(
          'category',
          (categoryParamFor(v) as PropertyCategory) ?? undefined,
        )
      } else if (key === 'region') {
        onUpdateFilter('region', v ?? undefined)
      } else if (key === 'neighborhood') {
        onUpdateFilter('neighborhood', v ?? undefined)
      } else if (key === 'price') {
        const range = v ? PRICE_MAP[v] : undefined
        onUpdateFilter('minPrice', range?.min ?? undefined)
        onUpdateFilter('maxPrice', range?.max ?? undefined)
      } else if (key === 'bedrooms') {
        onUpdateFilter('bedrooms', v ? Number(v) : undefined)
      } else if (key === 'parking') {
        onUpdateFilter('parking', v ? Number(v) : undefined)
      }
      setOpenDropdown(null)
    }
    return {
      options: cfg.options,
      selected: cfg.selected,
      singleSelect: true,
      onPick: (v: string) => applyValue(v),
      onSelect: (v: string) => toggleOption(cfg.setSelected, v),
      onClear: () => cfg.setSelected([]),
      onApply: () => {
        if (key === 'category') {
          onUpdateFilter(
            'category',
            (categoryParamFor(cfg.selected[0]) as PropertyCategory) ?? undefined,
          )
        } else if (key === 'region') {
          onUpdateFilter('region', cfg.selected[0] ?? undefined)
        } else if (key === 'neighborhood') {
          onUpdateFilter('neighborhood', cfg.selected[0] ?? undefined)
        } else if (key === 'price') {
          if (cfg.selected.length > 0) {
            const range = PRICE_MAP[cfg.selected[0]]
            if (range) {
              onUpdateFilter('minPrice', range.min ?? undefined)
              onUpdateFilter('maxPrice', range.max ?? undefined)
            }
          } else {
            onUpdateFilter('minPrice', undefined)
            onUpdateFilter('maxPrice', undefined)
          }
        } else if (key === 'bedrooms') {
          onUpdateFilter('bedrooms', cfg.selected[0] ? Number(cfg.selected[0]) : undefined)
        } else if (key === 'parking') {
          onUpdateFilter('parking', cfg.selected[0] ? Number(cfg.selected[0]) : undefined)
        }
        setOpenDropdown(null)
      },
    }
  }

  /* Count "extra" filters from the drawer that are NOT shown as the 4 main pills.
     Each amenity counts individually; each toggle counts +1 if not "Indiferente". */
  const extraFiltersCount = [
    !!(filters.type && (Array.isArray(filters.type) ? filters.type.length > 0 : filters.type)),
    !!filters.bathrooms,
    !!(filters.minArea || filters.maxArea),
    // neighborhood agora é um filtro principal (pill "Bairro"), não conta como extra
    !!filters.city,
    ...(filters.amenities ?? []).map(() => true),
    !!(filters.conditioned && filters.conditioned !== 'Indiferente'),
    !!(filters.furnished && filters.furnished !== 'Indiferente'),
    !!(filters.petFriendly && filters.petFriendly !== 'Indiferente'),
  ].filter(Boolean).length

  return (
    <>
      {/* ─── Mobile: [filtro icon] → [pills carrossel] ─── */}
      <div className="flex items-center gap-2 sm:hidden">
        {/* Advanced filter icon — FIRST (left) */}
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={onOpenDrawer}
            style={{ height: 40, width: 40, flexShrink: 0 }}
            className={`flex items-center justify-center rounded-xl border bg-white transition-colors ${
              extraFiltersCount > 0
                ? 'border-[#298ee6] text-[#298ee6]'
                : 'border-[#d8d8d8] text-[#595959] hover:border-[#298ee6]'
            }`}
            aria-label="Filtros avançados"
          >
            <Options24Regular className="size-5" />
          </button>
          {extraFiltersCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] flex items-center justify-center rounded-full bg-[#298ee6] text-white text-[10px] font-bold px-1 border-2 border-white pointer-events-none">
              {extraFiltersCount}
            </span>
          )}
        </div>

        {/* Scrollable pills — drag via pointer events (touch + mouse) */}
        <div
          ref={pillsScrollRef}
          className="flex items-center gap-2 flex-1 overflow-x-scroll [&::-webkit-scrollbar]:hidden select-none cursor-grab active:cursor-grabbing"
          style={{
            scrollbarWidth: 'none',
            // touch-action none lets pointer events handle scrolling instead of browser
            touchAction: 'none',
            overscrollBehaviorX: 'contain',
          }}
        >
          {dropdownConfigs.map((cfg) => (
            <div key={cfg.key} className="relative shrink-0">
              <MobileFilterPill
                label={cfg.label}
                value={cfg.display}
                onClick={() => toggleDropdown(cfg.key)}
                isOpen={openDropdown === cfg.key}
                hasValue={cfg.hasValue}
                onClear={cfg.onClear}
              />
              <FilterDropdownCard
                title={cfg.label}
                isOpen={openDropdown === cfg.key}
                onClose={() => setOpenDropdown(null)}
                {...getDropdownProps(cfg.key)}
              />
            </div>
          ))}
        </div>
      </div>

      {/* ─── Desktop: full-width filter bar ─── */}
      <div className="hidden sm:flex items-center gap-4">
        {dropdownConfigs.map((cfg) => (
          <div key={cfg.key} className="relative flex-1 min-w-0">
            <FilterButton
              label={cfg.label}
              value={cfg.display}
              onClick={() => toggleDropdown(cfg.key)}
              isOpen={openDropdown === cfg.key}
              hasValue={cfg.hasValue}
              onClear={cfg.onClear}
            />
            <FilterDropdownCard
              title={cfg.label}
              isOpen={openDropdown === cfg.key}
              onClose={() => setOpenDropdown(null)}
              {...getDropdownProps(cfg.key)}
            />
          </div>
        ))}

        {/* Advanced filter button — desktop */}
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={onOpenDrawer}
            className={`flex items-center justify-center size-12 rounded-full transition-colors ${
              extraFiltersCount > 0
                ? 'bg-white text-[#298ee6]'
                : 'bg-white/70 text-[#595959] hover:bg-white hover:text-[#298ee6]'
            }`}
            aria-label="Filtros avançados"
          >
            <Options24Regular className="size-6" />
          </button>
          {extraFiltersCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] flex items-center justify-center rounded-full bg-[#298ee6] text-white text-[10px] font-bold px-1 border-2 border-white pointer-events-none">
              {extraFiltersCount}
            </span>
          )}
        </div>
      </div>
    </>
  )
}
