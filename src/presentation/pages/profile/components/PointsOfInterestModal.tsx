'use client'

import { useState, useRef, useEffect } from 'react'
import {
  Dismiss24Regular,
  Search20Regular,
  Options24Regular,
  Add20Regular,
  ChevronDown16Regular,
  Delete20Regular,
} from '@fluentui/react-icons'
import { useProfile, type PointOfInterest } from '@/presentation/contexts/ProfileContext'

interface PointsOfInterestModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

/* ── Categories ── */
const CATEGORIES = [
  { key: 'Endereco de trabalho', label: 'Trabalho' },
  { key: 'Centros de estudos', label: 'Escola / Centro de estudos' },
  { key: 'Academia e Cuidados', label: 'Academia e Cuidados' },
  { key: 'Lazer e Cultura', label: 'Lazer e Cultura' },
]

const PIN_ICONS = ['🏢', '🎓', '🏋️', '🌿']

/* ── Mock addresses for elastic search ── */
const MOCK_ADDRESSES = [
  { name: 'Av. Paulista, 1000', detail: 'Bela Vista, Sao Paulo - SP' },
  { name: 'Rua Augusta, 500', detail: 'Consolacao, Sao Paulo - SP' },
  { name: 'Av. Faria Lima, 2000', detail: 'Pinheiros, Sao Paulo - SP' },
  { name: 'Rua Oscar Freire, 300', detail: 'Jardins, Sao Paulo - SP' },
  { name: 'Al. Santos, 800', detail: 'Cerqueira Cesar, Sao Paulo - SP' },
  { name: 'Av. Reboucas, 1200', detail: 'Pinheiros, Sao Paulo - SP' },
  { name: 'Rua Consolacao, 2000', detail: 'Consolacao, Sao Paulo - SP' },
  { name: 'Av. Brasil, 1500', detail: 'Jardim America, Sao Paulo - SP' },
  { name: 'Rua Barão de Jaguara, 400', detail: 'Centro, Campinas - SP' },
  { name: 'Av. Norte-Sul, 700', detail: 'Jardim Chapadão, Campinas - SP' },
]

/* ── Map pin ── */
const MapPin = ({
  category,
  x,
  y,
  dimmed,
}: {
  category: string
  x: number
  y: number
  dimmed?: boolean
}) => {
  const catIndex = CATEGORIES.findIndex((c) => c.key === category)
  const icon = PIN_ICONS[catIndex] || '❓'

  return (
    <div
      className={`absolute z-10 flex flex-col items-center pointer-events-none transition-opacity duration-300 ${dimmed ? 'opacity-25' : 'opacity-100'}`}
      style={{ left: `${x}%`, top: `${y}%`, transform: 'translate(-50%, -100%)' }}
    >
      <div className="w-12 h-14 flex flex-col items-center">
        <div className="w-11 h-11 rounded-full bg-[#298ee6] flex items-center justify-center shadow-lg border-[2.5px] border-white">
          <span className="text-base">{icon}</span>
        </div>
        <div className="w-0 h-0 border-l-[7px] border-r-[7px] border-t-[9px] border-l-transparent border-r-transparent border-t-[#298ee6] -mt-[1px]" />
      </div>
    </div>
  )
}

/* ── Category dropdown card (matching screenshot) ── */
const CategoryDropdown = ({
  value,
  onChange,
}: {
  value: string | null
  onChange: (v: string | null) => void
}) => {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    if (open) document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [open])

  const selectedLabel = CATEGORIES.find((c) => c.key === value)?.label

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={`flex items-center gap-2 border rounded-xl px-4 py-2.5 min-w-[200px] transition-colors ${
          open ? 'border-[#298ee6]' : 'border-[#d8d8d8]'
        }`}
      >
        <div className="flex-1 text-left">
          <span className="block font-manrope text-[11px] text-[#595959]">Ponto de interesse</span>
          <span className={`block font-manrope text-sm font-medium ${value ? 'text-[#1a1a1a]' : 'text-[#808080]'}`}>
            {selectedLabel || 'Selecionar...'}
          </span>
        </div>
        <ChevronDown16Regular className={`size-4 text-[#595959] transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="absolute top-full right-0 mt-2 bg-white rounded-2xl border border-[#e8e8e8] shadow-[0px_8px_32px_rgba(0,0,0,0.12)] z-20 py-5 px-6 min-w-[260px]">
          <p className="font-manrope text-base font-bold text-[#1a1a1a] mb-4">Ponto de interesse</p>
          {CATEGORIES.map((cat) => (
            <button
              key={cat.key}
              type="button"
              onClick={() => { onChange(cat.key); setOpen(false) }}
              className={`block w-full text-left py-3 font-manrope text-sm transition-colors ${
                value === cat.key ? 'text-[#298ee6] font-semibold' : 'text-[#1a1a1a] hover:text-[#298ee6]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/* ── Floating saved points panel (appears over the map) ── */
const SavedPointsPanel = ({
  points,
  onDelete,
}: {
  points: PointOfInterest[]
  onDelete: (id: string) => void
}) => {
  if (points.length === 0) {
    return (
      <div className="p-5">
        <p className="font-manrope text-sm text-[#808080]">Nenhum ponto salvo ainda.</p>
      </div>
    )
  }

  return (
    <div className="p-5">
      <p className="font-manrope text-sm font-bold text-[#1a1a1a] mb-3">Pontos salvos</p>
      <div className="flex flex-col gap-2">
        {points.map((poi) => {
          const catLabel = CATEGORIES.find((c) => c.key === poi.category)?.label || poi.category
          return (
            <div
              key={poi.id}
              className="flex items-center justify-between gap-3"
            >
              <div className="flex-1 min-w-0">
                <p className="font-manrope text-xs font-semibold text-[#595959]">{catLabel}</p>
                <p className="font-manrope text-sm font-bold text-[#1a1a1a] truncate">{poi.address}</p>
              </div>
              <button
                type="button"
                onClick={() => onDelete(poi.id)}
                className="w-8 h-8 flex items-center justify-center text-[#808080] hover:text-[#d32f2f] transition-colors flex-shrink-0"
              >
                <Delete20Regular className="w-5 h-5" />
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function PointsOfInterestModal({ isOpen, onClose, onSuccess }: PointsOfInterestModalProps) {
  const { pointsOfInterest, addPointOfInterest, removePointOfInterest } = useProfile()

  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [showSavedPanel, setShowSavedPanel] = useState(false)
  const [selectedAddress, setSelectedAddress] = useState<string | null>(null)
  const [mapClickPoint, setMapClickPoint] = useState<{ x: number; y: number } | null>(null)

  useEffect(() => {
    if (isOpen) {
      setSelectedCategory(null)
      setSearchQuery('')
      setShowSavedPanel(false)
      setSelectedAddress(null)
      setMapClickPoint(null)
    }
  }, [isOpen])

  useEffect(() => {
    if (isOpen) document.body.style.overflow = 'hidden'
    else document.body.style.overflow = ''
    return () => { document.body.style.overflow = '' }
  }, [isOpen])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    if (isOpen) window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [isOpen, onClose])

  const filteredAddresses = searchQuery.length > 1
    ? MOCK_ADDRESSES.filter((a) =>
        `${a.name} ${a.detail}`.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : []

  const handleSelectAddress = (addr: typeof MOCK_ADDRESSES[0]) => {
    setSearchQuery(`${addr.name} - ${addr.detail}`)
    setSelectedAddress(`${addr.name} - ${addr.detail}`)
    setShowSuggestions(false)
  }

  const handleSavePoint = () => {
    const address = selectedAddress || searchQuery.trim()
    if (!selectedCategory || !address) return
    const newPoint: PointOfInterest = {
      id: `poi-${Date.now()}`,
      category: selectedCategory,
      label: selectedCategory,
      address,
    }
    addPointOfInterest(newPoint)
    setSearchQuery('')
    setSelectedAddress(null)
    setSelectedCategory(null)
    setMapClickPoint(null)
    onSuccess()
  }

  const handleMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setMapClickPoint({ x, y })
    if (!selectedAddress) {
      setSearchQuery(`Local selecionado no mapa`)
      setSelectedAddress(`Local selecionado no mapa (${x.toFixed(1)}, ${y.toFixed(1)})`)
    }
  }

  const handleDeletePoint = (id: string) => {
    removePointOfInterest(id)
  }

  // Pin positions (deterministic based on index)
  const pinPositions = pointsOfInterest.map((_, i) => ({
    x: 15 + ((i * 37 + 13) % 65),
    y: 15 + ((i * 29 + 17) % 60),
  }))

  const canSave = !!selectedCategory && !!(selectedAddress || searchQuery.trim())

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 bg-white flex flex-col">
      {/* ── Header ── */}
      <div className="flex items-center justify-between px-6 lg:px-10 py-5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex items-center justify-center w-10 h-10 rounded-full border border-[#d8d8d8] text-[#1a1a1a] hover:bg-[#f2f2f2] transition-colors flex-shrink-0"
            aria-label="Voltar"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M12 5l-5 5 5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <h1 className="font-manrope text-2xl font-bold text-[#1a1a1a]">Pontos de interesse</h1>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-[#f2f2f2] transition-colors text-[#1a1a1a]"
        >
          <Dismiss24Regular className="w-6 h-6" />
        </button>
      </div>

      {/* ── Toolbar ── */}
      <div className="relative z-20 flex items-center gap-3 px-6 lg:px-10 py-3">
        {/* Filter toggle — opens floating saved points panel */}
        <div className="relative flex-shrink-0">
          <button
            type="button"
            onClick={() => setShowSavedPanel(!showSavedPanel)}
            className={`w-12 h-12 flex items-center justify-center rounded-xl border-2 transition-colors ${
              showSavedPanel
                ? 'border-[#298ee6] bg-[#f0f7ff] text-[#298ee6]'
                : 'border-[#d8d8d8] text-[#1a1a1a] hover:border-[#298ee6]'
            }`}
          >
            <Options24Regular className="w-5 h-5" />
          </button>
        </div>

        {/* Search input */}
        <div className="flex-1 relative">
          <div className="flex items-center border-2 border-[#d8d8d8] rounded-xl px-4 py-2 focus-within:border-[#298ee6] transition-colors bg-white">
            <div className="flex-1">
              <span className="block font-manrope text-[11px] text-[#595959] font-medium">Endereco</span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setSelectedAddress(null)
                  setShowSuggestions(true)
                }}
                onFocus={() => setShowSuggestions(true)}
                placeholder="Pesquisar por nome de local, endereco, bairro"
                className="w-full bg-transparent text-sm text-[#1a1a1a] font-manrope font-medium outline-none placeholder:text-[#808080]"
              />
            </div>
            <Search20Regular className="w-5 h-5 text-[#1a1a1a] ml-2 flex-shrink-0" />
          </div>

          {/* Elastic search suggestions */}
          {showSuggestions && filteredAddresses.length > 0 && (
            <div className="absolute top-full left-0 right-0 bg-white rounded-2xl border border-[#e8e8e8] shadow-[0px_8px_32px_rgba(0,0,0,0.12)] mt-2 z-30 max-h-[300px] overflow-y-auto py-2">
              {filteredAddresses.map((addr) => (
                <button
                  key={`${addr.name}-${addr.detail}`}
                  type="button"
                  onClick={() => handleSelectAddress(addr)}
                  className="flex items-start gap-3 w-full text-left px-5 py-3 hover:bg-[#f0f7ff] transition-colors"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="mt-0.5 flex-shrink-0">
                    <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 110-5 2.5 2.5 0 010 5z" fill="#298ee6" />
                  </svg>
                  <div>
                    <p className="font-manrope text-sm font-semibold text-[#1a1a1a]">{addr.name}</p>
                    <p className="font-manrope text-xs text-[#595959]">{addr.detail}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Category dropdown */}
        <CategoryDropdown
          value={selectedCategory}
          onChange={setSelectedCategory}
        />

        {/* Save point button */}
        <button
          type="button"
          onClick={handleSavePoint}
          disabled={!canSave}
          className="flex items-center gap-2 px-6 py-3.5 bg-[#298ee6] hover:bg-[#2180d0] text-white font-manrope font-bold text-sm rounded-xl transition-colors flex-shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Add20Regular className="w-5 h-5" />
          Salvar ponto
        </button>
      </div>

      {/* ── Map area ── */}
      <div
        className="flex-1 relative overflow-hidden bg-[#EAE3D4] cursor-crosshair"
        onClick={handleMapClick}
      >
        {/* ── Floating saved points panel (over the map) ── */}
        {showSavedPanel && (
          <div className="absolute top-4 left-6 lg:left-10 z-30 bg-white rounded-2xl shadow-[0px_8px_32px_rgba(0,0,0,0.12)] border border-[#e8e8e8] min-w-[280px] max-w-[320px]">
            <SavedPointsPanel points={pointsOfInterest} onDelete={handleDeletePoint} />
          </div>
        )}
        {/* Simulated map */}
        <div className="absolute inset-0">
          {/* Road grid */}
          <svg className="w-full h-full" preserveAspectRatio="none">
            {/* Main roads - lighter */}
            <line x1="20%" y1="0" x2="20%" y2="100%" stroke="#d4cfc4" strokeWidth="4" />
            <line x1="45%" y1="0" x2="45%" y2="100%" stroke="#d4cfc4" strokeWidth="4" />
            <line x1="70%" y1="0" x2="70%" y2="100%" stroke="#d4cfc4" strokeWidth="4" />
            <line x1="0" y1="25%" x2="100%" y2="25%" stroke="#d4cfc4" strokeWidth="4" />
            <line x1="0" y1="50%" x2="100%" y2="50%" stroke="#d4cfc4" strokeWidth="4" />
            <line x1="0" y1="75%" x2="100%" y2="75%" stroke="#d4cfc4" strokeWidth="4" />
            {/* Secondary roads */}
            <line x1="33%" y1="0" x2="33%" y2="100%" stroke="#ddd8cc" strokeWidth="2" />
            <line x1="58%" y1="0" x2="58%" y2="100%" stroke="#ddd8cc" strokeWidth="2" />
            <line x1="83%" y1="0" x2="83%" y2="100%" stroke="#ddd8cc" strokeWidth="2" />
            <line x1="0" y1="38%" x2="100%" y2="38%" stroke="#ddd8cc" strokeWidth="2" />
            <line x1="0" y1="63%" x2="100%" y2="63%" stroke="#ddd8cc" strokeWidth="2" />
            <line x1="0" y1="88%" x2="100%" y2="88%" stroke="#ddd8cc" strokeWidth="2" />
            {/* Avenues (yellow) */}
            <line x1="5%" y1="10%" x2="95%" y2="90%" stroke="#E8C94A" strokeWidth="5" opacity="0.5" />
            <line x1="15%" y1="0" x2="85%" y2="100%" stroke="#E8C94A" strokeWidth="5" opacity="0.5" />
          </svg>

          {/* Neighborhood labels */}
          <div className="absolute top-[12%] left-[12%] font-manrope text-[11px] text-[#8a8272] font-semibold tracking-wider uppercase">Jardim Chapadao</div>
          <div className="absolute top-[8%] left-[45%] font-manrope text-[11px] text-[#8a8272] font-semibold tracking-wider uppercase">Guanabara</div>
          <div className="absolute top-[35%] left-[38%] font-manrope text-[11px] text-[#8a8272] font-semibold tracking-wider uppercase">Centro</div>
          <div className="absolute top-[20%] right-[10%] font-manrope text-[11px] text-[#8a8272] font-semibold tracking-wider uppercase">Cambui</div>
          <div className="absolute bottom-[30%] left-[20%] font-manrope text-[11px] text-[#8a8272] font-semibold tracking-wider uppercase">Vila Industrial</div>
          <div className="absolute bottom-[18%] right-[18%] font-manrope text-[11px] text-[#8a8272] font-semibold tracking-wider uppercase">Jardim das Paineiras</div>
          <div className="absolute top-[55%] right-[30%] font-manrope text-[10px] text-[#8a8272] font-medium">Rua Maria Monteiro</div>
          <div className="absolute bottom-[40%] left-[42%] font-manrope text-[10px] text-[#8a8272] font-medium">Rua Cônego Cipião</div>

          {/* Green park areas */}
          <div className="absolute top-[4%] right-[3%] w-20 h-14 bg-[#b8d4a3] rounded-xl opacity-50" />
          <div className="absolute bottom-[8%] left-[3%] w-14 h-10 bg-[#b8d4a3] rounded-lg opacity-50" />
          <div className="absolute top-[60%] right-[8%] w-10 h-10 bg-[#b8d4a3] rounded-full opacity-40" />

          {/* POI markers (+ signs for landmarks) */}
          <div className="absolute top-[42%] left-[35%] text-red-400 text-xs font-bold">+</div>
          <div className="absolute bottom-[30%] left-[35%] text-red-400 text-xs font-bold">+</div>
        </div>

        {/* POI Pins — filtered by selected category */}
        {pointsOfInterest.map((poi, i) => (
          <MapPin
            key={poi.id}
            category={poi.category}
            x={pinPositions[i]?.x || 50}
            y={pinPositions[i]?.y || 50}
            dimmed={!!selectedCategory && poi.category !== selectedCategory}
          />
        ))}

        {/* Map click indicator */}
        {mapClickPoint && (
          <div
            className="absolute z-20 pointer-events-none"
            style={{ left: `${mapClickPoint.x}%`, top: `${mapClickPoint.y}%`, transform: 'translate(-50%, -50%)' }}
          >
            <div className="w-6 h-6 rounded-full border-3 border-[#298ee6] bg-[#298ee6]/20 animate-pulse" />
          </div>
        )}

        {/* Empty state */}
        {pointsOfInterest.length === 0 && !mapClickPoint && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="bg-white/95 backdrop-blur-sm rounded-2xl px-8 py-6 flex flex-col items-center gap-3 shadow-lg pointer-events-auto">
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none">
                <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 110-5 2.5 2.5 0 010 5z" fill="#298ee6" />
              </svg>
              <p className="font-manrope text-sm text-[#595959] text-center max-w-[280px]">
                Pesquise um endereco, selecione a categoria e clique em <strong className="text-[#1a1a1a]">Salvar ponto</strong>.
                <br /><span className="text-xs mt-1 block">Voce tambem pode clicar no mapa para selecionar um local.</span>
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
