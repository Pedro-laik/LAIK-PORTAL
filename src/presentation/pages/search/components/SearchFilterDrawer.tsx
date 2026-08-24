'use client'

import { useState, useEffect } from 'react'
import {
  Dismiss24Regular,
  Add16Regular,
  Subtract16Regular,
  Search20Regular,
  Dismiss12Regular,
  ChevronLeft24Regular,
  ChevronRight16Regular,
} from '@fluentui/react-icons'
import type {
  IPropertyFilter,
  PropertyCategory,
  PropertyPurpose,
  PropertyType,
} from '@/domain/models'
import { getTenantConfig } from '@/infra/config/tenant'

interface SearchFilterDrawerProps {
  isOpen: boolean
  onClose: () => void
  filters: IPropertyFilter
  total: number
  onApply: (updates: Record<string, string | number | undefined | null>) => void
  onClear: () => void
}

// "Interesse" (antigo "Pretensão"): lançamento vs pronto (categoria Abyara).
const INTERESSE_OPTIONS: { label: string; value: PropertyCategory }[] = [
  { label: 'Lançamento', value: 'lancamentos' },
  { label: 'Pronto', value: 'prontos' },
]

const REGIAO_OPTIONS = [
  { label: 'São Paulo', value: 'sao-paulo' },
  { label: 'ABC Paulista', value: 'abc' },
]

/* Extended type list — grouped by purpose */
const TYPES_BY_PURPOSE: Record<PropertyPurpose, string[]> = {
  comprar: [
    'Apartamento', 'Apartamento Duplex', 'Apartamento Garden', 'Apartamento Triplex',
    'Área', 'Bangalô', 'Box / Garagem', 'Casa', 'Chácara', 'Cobertura',
    'Edícula', 'Flat', 'Ilha', 'Kitnet', 'Loft', 'Penthouse',
    'Rancho', 'Sobrado', 'Studio', 'Terreno', 'Village',
  ],
  alugar: [
    'Andar corporativo', 'Área', 'Barracão', 'Box / Garagem', 'Casa',
    'Conjunto', 'Edícula', 'Galpão', 'Hotel', 'Ilha', 'Laje', 'Loja',
    'Pavilhão', 'Ponto', 'Pousada', 'Prédio', 'Resort', 'Sala',
    'Salão', 'Sobrado', 'Terreno',
  ],
  temporada: [
    'Área', 'Casa', 'Chácara', 'Edícula', 'Fazenda', 'Haras',
    'Rancho', 'Sítio', 'Sobrado', 'Terreno',
  ],
}

/* Flat list for when no purpose is selected */
const ALL_TYPES = Array.from(
  new Set(Object.values(TYPES_BY_PURPOSE).flat())
).sort()

/* Map display labels → PropertyType for filter application */
function labelToPropertyType(label: string): PropertyType | null {
  const map: Record<string, PropertyType> = {
    'Apartamento': 'apartamento', 'Apartamento Duplex': 'apartamento',
    'Apartamento Garden': 'apartamento', 'Apartamento Triplex': 'apartamento',
    'Flat': 'apartamento', 'Kitnet': 'apartamento', 'Loft': 'apartamento',
    'Penthouse': 'apartamento', 'Studio': 'apartamento',
    'Casa': 'casa', 'Sobrado': 'casa', 'Village': 'casa', 'Bangalô': 'casa',
    'Chácara': 'casa', 'Rancho': 'rural', 'Sítio': 'rural', 'Fazenda': 'rural',
    'Haras': 'rural', 'Área': 'rural',
    'Cobertura': 'cobertura',
    'Terreno': 'terreno', 'Edícula': 'terreno',
    'Sala': 'comercial', 'Salão': 'comercial', 'Loja': 'comercial',
    'Conjunto': 'comercial', 'Andar corporativo': 'comercial', 'Prédio': 'comercial',
    'Galpão': 'comercial', 'Pavilhão': 'comercial', 'Barracão': 'comercial',
    'Box / Garagem': 'comercial', 'Hotel': 'comercial', 'Resort': 'comercial',
    'Pousada': 'comercial', 'Ponto': 'comercial', 'Laje': 'comercial',
    'Ilha': 'rural',
  }
  return map[label] ?? null
}

const TOGGLE_OPTIONS = ['Indiferente', 'Sim', 'Nao']

const AMENITY_OPTIONS = [
  'Adega', 'Aquecimento solar', 'Ar condicionado', 'Armario closet',
  'Beira mar', 'Churrasqueira', 'Piscina', 'Academia', 'Salao de Festas',
  'Bicicletario', 'Playground', 'Quadra esportiva', 'Sauna', 'Spa',
  'Coworking', 'Pet place', 'Lavanderia', 'Portaria 24h',
]

const NEIGHBORHOODS = ['Lapa', 'Perdizes', 'Ipiranga', 'Vila Madalena', 'Pinheiros', 'Moema']

/* ─── Custom Checkbox ─── */
const CustomCheckbox = ({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange: () => void
  label: string
}) => (
  <label className="flex items-center gap-3 cursor-pointer py-3 px-1 border-b border-[#f2f2f2] last:border-0 active:bg-[#f9f9f9] transition-colors">
    <span
      onClick={onChange}
      className={`flex-shrink-0 w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all ${
        checked
          ? 'bg-[#298ee6] border-[#298ee6]'
          : 'bg-white border-[#d8d8d8]'
      }`}
    >
      {checked && (
        <svg width="12" height="10" viewBox="0 0 12 10" fill="none">
          <path
            d="M1 5L4.5 8.5L11 1.5"
            stroke="white"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </span>
    <span
      onClick={onChange}
      className={`text-sm font-medium transition-colors ${
        checked ? 'text-[#1a1a1a]' : 'text-[#595959]'
      }`}
    >
      {label}
    </span>
  </label>
)

/* ─── Counter Stepper ─── */
const CounterStepper = ({
  label,
  value,
  onChange,
}: {
  label: string
  value: number | undefined
  onChange: (val: number | undefined) => void
}) => {
  const displayValue = value ?? 0
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm font-medium text-[#1a1a1a]">{label}</span>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => onChange(displayValue > 0 ? displayValue - 1 || undefined : undefined)}
          disabled={displayValue === 0}
          className="flex items-center justify-center size-8 rounded-full border border-[#d8d8d8] text-[#595959] hover:border-[#298ee6] hover:text-[#298ee6] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          <Subtract16Regular />
        </button>
        <span className="w-16 text-center text-sm font-medium text-[#1a1a1a]">
          {displayValue === 0 ? 'Qualquer' : displayValue}
        </span>
        <button
          type="button"
          onClick={() => onChange((displayValue || 0) + 1)}
          className="flex items-center justify-center size-8 rounded-full border border-[#d8d8d8] text-[#595959] hover:border-[#298ee6] hover:text-[#298ee6] transition-colors"
        >
          <Add16Regular />
        </button>
      </div>
    </div>
  )
}

/* ─── Range Input ─── */
const RangeInput = ({
  label, minValue, maxValue, onMinChange, onMaxChange,
  minPlaceholder, maxPlaceholder, unit,
}: {
  label: string
  minValue: number | undefined
  maxValue: number | undefined
  onMinChange: (val: number | undefined) => void
  onMaxChange: (val: number | undefined) => void
  minPlaceholder: string
  maxPlaceholder: string
  unit?: string
}) => (
  <div className="flex flex-col gap-3">
    <span className="text-sm font-semibold text-[#1a1a1a]">{label}</span>
    <div className="flex items-center gap-3">
      <div className="flex-1 relative">
        <input
          type="number"
          value={minValue ?? ''}
          onChange={(e) => onMinChange(e.target.value ? Number(e.target.value) : undefined)}
          placeholder={minPlaceholder}
          className="w-full rounded-xl border border-[#d8d8d8] px-4 py-2.5 text-sm text-[#1a1a1a] placeholder:text-[#808080] focus:border-[#298ee6] focus:outline-none transition-colors"
        />
        {unit && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#808080]">{unit}</span>
        )}
      </div>
      <span className="text-sm text-[#808080]">ate</span>
      <div className="flex-1 relative">
        <input
          type="number"
          value={maxValue ?? ''}
          onChange={(e) => onMaxChange(e.target.value ? Number(e.target.value) : undefined)}
          placeholder={maxPlaceholder}
          className="w-full rounded-xl border border-[#d8d8d8] px-4 py-2.5 text-sm text-[#1a1a1a] placeholder:text-[#808080] focus:border-[#298ee6] focus:outline-none transition-colors"
        />
        {unit && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#808080]">{unit}</span>
        )}
      </div>
    </div>
  </div>
)

/* ─── Toggle Pills ─── */
const TogglePills = ({
  label, value, onChange, options = TOGGLE_OPTIONS,
}: {
  label: string
  value: string
  onChange: (val: string) => void
  options?: string[]
}) => (
  <div className="flex items-center justify-between">
    <span className="text-sm font-medium text-[#1a1a1a]">{label}</span>
    <div className="flex items-center gap-1 rounded-3xl border border-[#d8d8d8] p-0.5">
      {options.map((opt) => (
        <button
          key={opt}
          type="button"
          onClick={() => onChange(opt)}
          className={`px-3 py-1.5 rounded-3xl text-xs font-medium transition-colors ${
            value === opt ? 'bg-[#298ee6] text-white' : 'text-[#808080] hover:text-[#595959]'
          }`}
        >
          {opt}
        </button>
      ))}
    </div>
  </div>
)

/* ═══════════════════════════════════════════════════════════════ */
export const SearchFilterDrawer = ({
  isOpen, onClose, filters, total, onApply, onClear,
}: SearchFilterDrawerProps) => {
  /* ── Navigation state inside the drawer ── */
  type DrawerView = 'main' | 'tipo-imovel' | 'comodidades'
  const [view, setView] = useState<DrawerView>('main')

  /* ── Filter local state ── */
  const [localCategory, setLocalCategory] = useState<PropertyCategory | undefined>(filters.category)
  const [localRegion, setLocalRegion] = useState<string | undefined>(filters.region)
  const [localDeliveryYear, setLocalDeliveryYear] = useState<number | undefined>(filters.deliveryYear)
  const [localTypeLabels, setLocalTypeLabels] = useState<string[]>([])
  const [localBedrooms, setLocalBedrooms] = useState<number | undefined>(filters.bedrooms)
  const [localBathrooms, setLocalBathrooms] = useState<number | undefined>(filters.bathrooms)
  const [localParking, setLocalParking] = useState<number | undefined>(filters.parking)
  const [localMinPrice, setLocalMinPrice] = useState<number | undefined>(filters.minPrice)
  const [localMaxPrice, setLocalMaxPrice] = useState<number | undefined>(filters.maxPrice)
  const [localMinArea, setLocalMinArea] = useState<number | undefined>(filters.minArea)
  const [localMaxArea, setLocalMaxArea] = useState<number | undefined>(filters.maxArea)
  const [localAmenities, setLocalAmenities] = useState<string[]>(filters.amenities || [])
  const [localNeighborhoods, setLocalNeighborhoods] = useState<string[]>(
    filters.neighborhood ? filters.neighborhood.split(',') : [],
  )
  const [neighborhoodSearch, setNeighborhoodSearch] = useState('')
  const [showAllAmenities, setShowAllAmenities] = useState(false)
  const [condToggle, setCondToggle] = useState('Indiferente')
  const [furnishedToggle, setFurnishedToggle] = useState('Indiferente')
  const [petToggle, setPetToggle] = useState('Indiferente')

  /* Sync when opening */
  useEffect(() => {
    if (isOpen) {
      setView('main')
      setLocalCategory(filters.category)
      setLocalRegion(filters.region)
      setLocalDeliveryYear(filters.deliveryYear)
      setLocalTypeLabels(filters.typeLabels || [])
      setLocalBedrooms(filters.bedrooms)
      setLocalBathrooms(filters.bathrooms)
      setLocalParking(filters.parking)
      setLocalMinPrice(filters.minPrice)
      setLocalMaxPrice(filters.maxPrice)
      setLocalMinArea(filters.minArea)
      setLocalMaxArea(filters.maxArea)
      setLocalAmenities(filters.amenities || [])
      setLocalNeighborhoods(filters.neighborhood ? filters.neighborhood.split(',') : [])
      setCondToggle(filters.conditioned ?? 'Indiferente')
      setFurnishedToggle(filters.furnished ?? 'Indiferente')
      setPetToggle(filters.petFriendly ?? 'Indiferente')
    }
  }, [isOpen, filters])

  const toggleTypeLabel = (label: string) => {
    setLocalTypeLabels((prev) =>
      prev.includes(label) ? prev.filter((t) => t !== label) : [...prev, label],
    )
  }

  const toggleAmenity = (amenity: string) => {
    setLocalAmenities((prev) =>
      prev.includes(amenity) ? prev.filter((a) => a !== amenity) : [...prev, amenity],
    )
  }

  const addNeighborhood = (n: string) => {
    if (!localNeighborhoods.includes(n)) setLocalNeighborhoods((prev) => [...prev, n])
    setNeighborhoodSearch('')
  }

  const removeNeighborhood = (n: string) => {
    setLocalNeighborhoods((prev) => prev.filter((x) => x !== n))
  }

  const filteredNeighborhoods = NEIGHBORHOODS.filter(
    (n) => n.toLowerCase().includes(neighborhoodSearch.toLowerCase()) && !localNeighborhoods.includes(n),
  )

  const handleApply = () => {
    // Map display labels → domain PropertyType values
    const domainTypes = localTypeLabels
      .map(labelToPropertyType)
      .filter((t): t is PropertyType => t !== null)
    const uniqueTypes = Array.from(new Set(domainTypes))

    onApply({
      category: localCategory ?? null,
      region: localRegion ?? null,
      deliveryYear: localDeliveryYear ?? null,
      type: uniqueTypes.length > 0 ? uniqueTypes.join(',') : null,
      typeLabels: localTypeLabels.length > 0 ? localTypeLabels.join(',') : null,
      bedrooms: localBedrooms ?? null,
      bathrooms: localBathrooms ?? null,
      parking: localParking ?? null,
      minPrice: localMinPrice ?? null,
      maxPrice: localMaxPrice ?? null,
      minArea: localMinArea ?? null,
      maxArea: localMaxArea ?? null,
      amenities: localAmenities.length > 0 ? localAmenities.join(',') : null,
      neighborhood: localNeighborhoods.length > 0 ? localNeighborhoods.join(',') : null,
      conditioned: condToggle !== 'Indiferente' ? condToggle : null,
      furnished: furnishedToggle !== 'Indiferente' ? furnishedToggle : null,
      petFriendly: petToggle !== 'Indiferente' ? petToggle : null,
    })
    onClose()
  }

  const handleClear = () => {
    setLocalCategory(undefined)
    setLocalRegion(undefined)
    setLocalDeliveryYear(undefined)
    setLocalTypeLabels([])
    setLocalBedrooms(undefined)
    setLocalBathrooms(undefined)
    setLocalParking(undefined)
    setLocalMinPrice(undefined)
    setLocalMaxPrice(undefined)
    setLocalMinArea(undefined)
    setLocalMaxArea(undefined)
    setLocalAmenities([])
    setLocalNeighborhoods([])
    setCondToggle('Indiferente')
    setFurnishedToggle('Indiferente')
    setPetToggle('Indiferente')
    onClear() // clears ALL URL params including typeLabels
    onClose()
  }

  const visibleAmenities = showAllAmenities ? AMENITY_OPTIONS : AMENITY_OPTIONS.slice(0, 6)

  /* Type list shown based on selected purpose */
  // Sem seletor de "Pretensão" (removido): mostra todos os tipos, agrupados
  // depois por Residencial/Comercial no sub-view.
  const typeList = ALL_TYPES
  // Anos de entrega oferecidos: ano atual + próximos 5 (lançamentos futuros).
  const currentYear = new Date().getFullYear()
  const deliveryYears = Array.from({ length: 6 }, (_, i) => currentYear + i)

  const { tenant } = getTenantConfig()
  const isProntos = tenant === 'prontos'

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />

      {/* Modal */}
      <div className="absolute inset-0 flex items-end sm:items-center sm:justify-center sm:p-4 pointer-events-none">
        <div className="bg-white w-full sm:max-w-[780px] h-full sm:h-auto sm:max-h-[85vh] sm:rounded-3xl flex flex-col shadow-2xl pointer-events-auto overflow-hidden">

          {/* ══════════ VIEW: MAIN ══════════ */}
          {view === 'main' && (
            <>
              {/* Header */}
              <div className="flex items-center justify-between px-6 py-5 border-b border-[#f2f2f2] shrink-0">
                <h2 className="font-manrope text-xl font-bold text-[#1a1a1a]">Perfil do imóvel</h2>
                <button
                  type="button"
                  onClick={onClose}
                  className="flex items-center justify-center size-10 rounded-full text-[#595959] hover:bg-[#f2f2f2] transition-colors"
                >
                  <Dismiss24Regular />
                </button>
              </div>

              {/* Scrollable content */}
              <div className="flex-1 overflow-y-auto px-6 py-6 space-y-8">
                {/* Busca por região */}
                <div className="flex flex-col gap-3">
                  <span className="text-sm font-semibold text-[#1a1a1a]">Busque por região</span>
                  <div className="relative">
                    <Search20Regular className="absolute left-3 top-1/2 -translate-y-1/2 text-[#808080]" />
                    <input
                      type="text"
                      value={neighborhoodSearch}
                      onChange={(e) => setNeighborhoodSearch(e.target.value)}
                      placeholder="Digite o bairro..."
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#d8d8d8] text-sm text-[#1a1a1a] placeholder:text-[#808080] focus:border-[#298ee6] focus:outline-none transition-colors"
                    />
                    {neighborhoodSearch && filteredNeighborhoods.length > 0 && (
                      <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-xl border border-[#d8d8d8] shadow-lg z-10 py-1 max-h-40 overflow-y-auto">
                        {filteredNeighborhoods.map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => addNeighborhood(n)}
                            className="w-full text-left px-4 py-2 text-sm text-[#1a1a1a] hover:bg-[#f2f2f2]"
                          >
                            {n}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  {localNeighborhoods.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {localNeighborhoods.map((n) => (
                        <span
                          key={n}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#f2f2f2] text-xs font-medium text-[#1a1a1a]"
                        >
                          {n}
                          <button type="button" onClick={() => removeNeighborhood(n)} className="text-[#808080] hover:text-[#1a1a1a]">
                            <Dismiss12Regular />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Características gerais */}
                <div className="flex flex-col gap-4">
                  <span className="text-base font-bold text-[#1a1a1a]">Características gerais</span>

                  {/* Interesse (antigo "Pretensão") ou Região */}
                  {isProntos ? (
                    <div className="flex flex-col gap-2">
                      <span className="text-sm font-medium text-[#595959]">Região</span>
                      <div className="flex flex-wrap gap-2">
                        {REGIAO_OPTIONS.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setLocalRegion(localRegion === opt.value ? undefined : opt.value)}
                            className={`px-4 py-2 rounded-xl text-sm font-medium border transition-colors ${
                              localRegion === opt.value
                                ? 'border-[#298ee6] bg-[#f0f7ff] text-[#298ee6]'
                                : 'border-[#d8d8d8] text-[#595959] hover:border-[#298ee6]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2">
                      <span className="text-sm font-medium text-[#595959]">Interesse</span>
                      <div className="flex flex-wrap gap-2">
                        {INTERESSE_OPTIONS.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setLocalCategory(localCategory === opt.value ? undefined : opt.value)}
                            className={`px-4 py-2 rounded-xl text-sm font-medium border transition-colors ${
                              localCategory === opt.value
                                ? 'border-[#298ee6] bg-[#f0f7ff] text-[#298ee6]'
                                : 'border-[#d8d8d8] text-[#595959] hover:border-[#298ee6]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Tipo de imóvel — navigates to sub-view */}
                  <div className="flex flex-col gap-2">
                    <span className="text-sm font-medium text-[#595959]">Tipo de imóvel</span>
                    <button
                      type="button"
                      onClick={() => setView('tipo-imovel')}
                      className="flex items-center justify-between w-full rounded-xl border border-[#d8d8d8] px-4 py-3 text-sm font-medium text-[#1a1a1a] hover:border-[#298ee6] transition-colors"
                    >
                      <span className={localTypeLabels.length > 0 ? 'text-[#298ee6]' : 'text-[#808080]'}>
                        {localTypeLabels.length > 0
                          ? localTypeLabels.length === 1
                            ? localTypeLabels[0]
                            : `${localTypeLabels.length} tipos selecionados`
                          : 'Selecionar tipos...'}
                      </span>
                      <ChevronRight16Regular className="text-[#808080]" />
                    </button>
                  </div>

                  {/* Entrega (antigo "Status") — ano de entrega do empreendimento.
                      Finalidade foi removida (pedido Abyara). */}
                  <div className="flex flex-col gap-2">
                    <span className="text-sm font-medium text-[#595959]">Entrega</span>
                    <div className="flex flex-wrap gap-2">
                      {deliveryYears.map((year) => (
                        <button
                          key={year}
                          type="button"
                          onClick={() => setLocalDeliveryYear(localDeliveryYear === year ? undefined : year)}
                          className={`px-4 py-2 rounded-xl text-sm font-medium border transition-colors ${
                            localDeliveryYear === year
                              ? 'border-[#298ee6] bg-[#f0f7ff] text-[#298ee6]'
                              : 'border-[#d8d8d8] text-[#595959] hover:border-[#298ee6]'
                          }`}
                        >
                          {year}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Acomodações */}
                <div className="flex flex-col gap-4">
                  <span className="text-base font-bold text-[#1a1a1a]">Acomodações</span>
                  <CounterStepper label="Quartos" value={localBedrooms} onChange={setLocalBedrooms} />
                  <CounterStepper label="Banheiros" value={localBathrooms} onChange={setLocalBathrooms} />
                  <CounterStepper label="Vagas" value={localParking} onChange={setLocalParking} />
                </div>

                {/* Valor */}
                <RangeInput
                  label="Valor"
                  minValue={localMinPrice} maxValue={localMaxPrice}
                  onMinChange={setLocalMinPrice} onMaxChange={setLocalMaxPrice}
                  minPlaceholder="R$ 50.000" maxPlaceholder="R$ 10.000.000"
                />

                {/* Área */}
                <RangeInput
                  label="Área"
                  minValue={localMinArea} maxValue={localMaxArea}
                  onMinChange={setLocalMinArea} onMaxChange={setLocalMaxArea}
                  minPlaceholder="10" maxPlaceholder="10.000"
                  unit="m²"
                />

                {/* Toggles */}
                <div className="flex flex-col gap-4">
                  <TogglePills label="Condomínio" value={condToggle} onChange={setCondToggle} />
                  <TogglePills label="Mobiliado" value={furnishedToggle} onChange={setFurnishedToggle} />
                  <TogglePills label="Aceita pet" value={petToggle} onChange={setPetToggle} />
                </div>

                {/* Comodidades */}
                <div className="flex flex-col gap-3">
                  <span className="text-base font-bold text-[#1a1a1a]">Comodidades</span>
                  <div className="grid grid-cols-2 gap-x-4">
                    {AMENITY_OPTIONS.slice(0, 6).map((amenity) => (
                      <CustomCheckbox
                        key={amenity}
                        label={amenity}
                        checked={localAmenities.includes(amenity)}
                        onChange={() => toggleAmenity(amenity)}
                      />
                    ))}
                  </div>
                  {AMENITY_OPTIONS.length > 6 && (
                    <button
                      type="button"
                      onClick={() => setView('comodidades')}
                      className="text-sm font-medium text-[#298ee6] hover:underline text-left flex items-center gap-1"
                    >
                      ↓ Mostrar mais
                    </button>
                  )}
                </div>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-between px-6 py-4 border-t border-[#f2f2f2] shrink-0">
                <button
                  type="button"
                  onClick={handleClear}
                  className="text-sm font-semibold text-[#595959] hover:text-[#1a1a1a] underline transition-colors"
                >
                  Limpar
                </button>
                <button
                  type="button"
                  onClick={handleApply}
                  className="px-8 py-3 rounded-xl bg-[#298ee6] text-white text-sm font-semibold hover:bg-[#1f7ad4] transition-colors"
                >
                  Mostrar {total > 1000 ? '1.000+' : total} imóveis
                </button>
              </div>
            </>
          )}

          {/* ══════════ VIEW: COMODIDADES ══════════ */}
          {view === 'comodidades' && (
            <>
              {/* Sub-view header */}
              <div className="flex items-center gap-3 px-4 py-5 border-b border-[#f2f2f2] shrink-0">
                <button
                  type="button"
                  onClick={() => setView('main')}
                  className="flex items-center justify-center size-10 rounded-full text-[#1a1a1a] hover:bg-[#f2f2f2] transition-colors"
                >
                  <ChevronLeft24Regular />
                </button>
                <h2 className="font-manrope text-xl font-bold text-[#1a1a1a] flex-1">
                  Comodidades
                  {localAmenities.length > 0 && (
                    <span className="ml-2 text-sm font-medium text-[#808080]">
                      ({localAmenities.length} selecionadas)
                    </span>
                  )}
                </h2>
                <button
                  type="button"
                  onClick={onClose}
                  className="flex items-center justify-center size-10 rounded-full text-[#595959] hover:bg-[#f2f2f2] transition-colors"
                >
                  <Dismiss24Regular />
                </button>
              </div>

              {/* Full amenities list */}
              <div className="flex-1 overflow-y-auto px-6 py-2">
                <div className="grid grid-cols-2 gap-x-4">
                  {AMENITY_OPTIONS.map((amenity) => (
                    <CustomCheckbox
                      key={amenity}
                      label={amenity}
                      checked={localAmenities.includes(amenity)}
                      onChange={() => toggleAmenity(amenity)}
                    />
                  ))}
                </div>
              </div>

              {/* Sub-view footer */}
              <div className="flex items-center justify-between px-6 py-4 border-t border-[#f2f2f2] shrink-0">
                <button
                  type="button"
                  onClick={() => setLocalAmenities([])}
                  className="text-sm font-semibold text-[#298ee6] hover:underline transition-colors"
                >
                  Limpar
                </button>
                <button
                  type="button"
                  onClick={() => setView('main')}
                  className="px-8 py-3 rounded-xl bg-[#298ee6] text-white text-sm font-semibold hover:bg-[#1f7ad4] transition-colors"
                >
                  Aplicar
                </button>
              </div>
            </>
          )}

          {/* ══════════ VIEW: TIPO DE IMÓVEL ══════════ */}
          {view === 'tipo-imovel' && (
            <>
              {/* Sub-view header */}
              <div className="flex items-center gap-3 px-4 py-5 border-b border-[#f2f2f2] shrink-0">
                <button
                  type="button"
                  onClick={() => setView('main')}
                  className="flex items-center justify-center size-10 rounded-full text-[#1a1a1a] hover:bg-[#f2f2f2] transition-colors"
                >
                  <ChevronLeft24Regular />
                </button>
                <h2 className="font-manrope text-xl font-bold text-[#1a1a1a] flex-1">
                  Tipo imóvel
                </h2>
                <button
                  type="button"
                  onClick={onClose}
                  className="flex items-center justify-center size-10 rounded-full text-[#595959] hover:bg-[#f2f2f2] transition-colors"
                >
                  <Dismiss24Regular />
                </button>
              </div>

              {/* Type list */}
              <div className="flex-1 overflow-y-auto px-6 py-2">
                {typeList.map((label) => (
                  <CustomCheckbox
                    key={label}
                    label={label}
                    checked={localTypeLabels.includes(label)}
                    onChange={() => toggleTypeLabel(label)}
                  />
                ))}
              </div>

              {/* Sub-view footer */}
              <div className="flex items-center justify-between px-6 py-4 border-t border-[#f2f2f2] shrink-0">
                <button
                  type="button"
                  onClick={() => setLocalTypeLabels([])}
                  className="text-sm font-semibold text-[#298ee6] hover:underline transition-colors"
                >
                  Limpar
                </button>
                <button
                  type="button"
                  onClick={() => setView('main')}
                  className="px-8 py-3 rounded-xl bg-[#298ee6] text-white text-sm font-semibold hover:bg-[#1f7ad4] transition-colors"
                >
                  Aplicar
                </button>
              </div>
            </>
          )}

        </div>
      </div>
    </div>
  )
}
