'use client'

import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import {
  Dismiss24Regular,
  ChevronLeft20Regular,
  ChevronRight20Regular,
  Add20Regular,
  Subtract20Regular,
  Dismiss16Regular,
} from '@fluentui/react-icons'
import { AreaIcon, BedroomIcon, BathroomIcon, ParkingIcon } from '@/presentation/components/icons/PropertyIcons'
import type { IVisit, IProperty } from '@/domain/models'

/* ─── Custom Icons matching reference ─── */

/** Three horizontal lines drag handle (≡) — bolder lines */
const DragHandleIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="3" y="5" width="14" height="2" rx="1" fill="currentColor" />
    <rect x="3" y="9" width="14" height="2" rx="1" fill="currentColor" />
    <rect x="3" y="13" width="14" height="2" rx="1" fill="currentColor" />
  </svg>
)

/** Circular checkbox – checked (mint green circle + white checkmark) */
const CheckboxCheckedIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="10" cy="10" r="9" fill="#298ee6" />
    <path d="M6 10.5L8.5 13L14 7.5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

/** Circular checkbox – unchecked (grey border circle) */
const CheckboxUncheckedIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="10" cy="10" r="8.5" stroke="#d8d8d8" strokeWidth="1.5" />
  </svg>
)

/* ─── Toast Icons ─── */
const ToastSuccessIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
    <circle cx="10" cy="10" r="10" fill="#5cd6a0" opacity="0.8" />
    <path d="M6 10.5L8.5 13L14 7.5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

const ToastErrorIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
    <circle cx="10" cy="10" r="10" fill="#f28b82" opacity="0.8" />
    <path d="M7 7L13 13M13 7L7 13" stroke="white" strokeWidth="2" strokeLinecap="round" />
  </svg>
)

/* ─── Toast Component ─── */
interface Toast {
  id: number
  type: 'success' | 'error'
  message: string
}

const MAX_TOUR_ITEMS = 3

/* ─── Types ─── */
interface TourItem {
  propertyId: string
  property: IProperty
  included: boolean
}

interface InitialTourData {
  name: string
  date: string
  time: string
  propertyIds: string[]
}

interface ScheduleTourModalProps {
  isOpen: boolean
  onClose: () => void
  initialVisit?: IVisit
  initialTour?: InitialTourData
  visitProperties?: IProperty[]
  onSchedule: (data: {
    tourName: string
    date: string
    time: string
    propertyIds: string[]
  }) => void
}

/* ─── Constants ─── */
const WEEKDAY_ABBR = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sab']
const MONTH_ABBR = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']
const TIME_SLOTS = [
  '8:00', '9:00', '10:00', '11:00',
  '12:00', '13:00', '14:00', '15:00',
  '16:00', '17:00', '18:00', '19:00',
]

/* ─── Helpers ─── */
function formatDateISO(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function getVisibleDates(weekOffset: number): Date[] {
  const today = new Date()
  const startDay = new Date(today)
  startDay.setDate(today.getDate() + weekOffset * 3)
  const dates: Date[] = []
  for (let i = 0; i < 3; i++) {
    const d = new Date(startDay)
    d.setDate(startDay.getDate() + i)
    dates.push(d)
  }
  return dates
}

/* ─── Simulated mini-map for tour ─── */
const TourMapView = ({ properties }: { properties: IProperty[] }) => {
  const withCoords = properties.filter((p) => p.latitude && p.longitude)

  if (withCoords.length === 0) {
    return (
      <div className="w-full h-full rounded-2xl bg-[#e8e4da] flex items-center justify-center">
        <span className="font-manrope text-sm text-[#808080]">Sem localização disponível</span>
      </div>
    )
  }

  const lats = withCoords.map((p) => p.latitude!)
  const lngs = withCoords.map((p) => p.longitude!)
  const minLat = Math.min(...lats)
  const maxLat = Math.max(...lats)
  const minLng = Math.min(...lngs)
  const maxLng = Math.max(...lngs)
  const latRange = maxLat - minLat || 0.01
  const lngRange = maxLng - minLng || 0.01

  const toPos = (lat: number, lng: number) => ({
    x: 10 + ((lng - minLng) / lngRange) * 80,
    y: 10 + ((maxLat - lat) / latRange) * 80,
  })

  const points = withCoords.map((p) => toPos(p.latitude!, p.longitude!))

  return (
    <div className="w-full h-full rounded-2xl bg-[#e8e4da] relative overflow-hidden">
      <div className="absolute inset-0">
        {[20, 40, 60, 80].map((pct) => (
          <div key={`h-${pct}`} className="absolute w-full" style={{ top: `${pct}%`, height: 1, backgroundColor: 'rgba(255,255,255,0.4)' }} />
        ))}
        {[20, 40, 60, 80].map((pct) => (
          <div key={`v-${pct}`} className="absolute h-full" style={{ left: `${pct}%`, width: 1, backgroundColor: 'rgba(255,255,255,0.4)' }} />
        ))}
      </div>

      {points.length > 1 && (
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
          <polyline
            points={points.map((p) => `${p.x},${p.y}`).join(' ')}
            fill="none"
            stroke="#298ee6"
            strokeWidth="0.8"
            strokeDasharray="2,1.5"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      )}

      {withCoords.map((prop, idx) => {
        const pos = toPos(prop.latitude!, prop.longitude!)
        return (
          <div
            key={prop.id}
            className="absolute flex items-center justify-center"
            style={{ left: `${pos.x}%`, top: `${pos.y}%`, transform: 'translate(-50%, -50%)' }}
          >
            <div className="w-8 h-8 rounded-full bg-[#298ee6] text-white flex items-center justify-center font-manrope font-bold text-xs shadow-md">
              {idx + 1}
            </div>
          </div>
        )
      })}

      <div className="absolute bottom-3 right-3 flex flex-col gap-1">
        <button type="button" className="size-7 rounded-lg bg-white shadow flex items-center justify-center">
          <Add20Regular className="size-4 text-[#595959]" />
        </button>
        <button type="button" className="size-7 rounded-lg bg-white shadow flex items-center justify-center">
          <Subtract20Regular className="size-4 text-[#595959]" />
        </button>
      </div>
    </div>
  )
}

/* ═══════════════════════════════════════════
   SCHEDULE TOUR MODAL
   ═══════════════════════════════════════════ */

export const ScheduleTourModal = ({
  isOpen,
  onClose,
  initialVisit,
  initialTour,
  visitProperties = [],
  onSchedule,
}: ScheduleTourModalProps) => {
  const overlayRef = useRef<HTMLDivElement>(null)

  /* ─── Date / Time state ─── */
  const [weekOffset, setWeekOffset] = useState(0)
  const [selectedDate, setSelectedDate] = useState<string>('')
  const [selectedTime, setSelectedTime] = useState<string>('')

  /* ─── Tour name ─── */
  const [tourName, setTourName] = useState('')

  /* ─── Tour items (reorderable) ─── */
  const [tourItems, setTourItems] = useState<TourItem[]>([])

  /* ─── Toast state ─── */
  const [toasts, setToasts] = useState<Toast[]>([])
  const toastIdRef = useRef(0)

  /* ─── Drag state ─── */
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null)
  const dragStartY = useRef(0)
  const itemRefs = useRef<(HTMLDivElement | null)[]>([])

  const visibleDates = useMemo(() => getVisibleDates(weekOffset), [weekOffset])

  /* ─── Toast helpers ─── */
  const addToast = useCallback((type: 'success' | 'error', message: string) => {
    const id = ++toastIdRef.current
    setToasts((prev) => [...prev, { id, type, message }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 4000)
  }, [])

  const removeToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  /* ─── Initialize state when modal opens ─── */
  useEffect(() => {
    if (!isOpen) return

    // Determine pre-selected property IDs
    const preSelectedIds = new Set<string>()

    if (initialTour) {
      // Reagendar a tour — pre-select all tour properties
      for (const id of initialTour.propertyIds) {
        preSelectedIds.add(id)
      }
      setSelectedDate(initialTour.date || formatDateISO(new Date()))
      setSelectedTime(initialTour.time || '')
      setTourName(initialTour.name || '')
    } else if (initialVisit) {
      // Reagendar individual visit
      preSelectedIds.add(initialVisit.property.id)
      if (initialVisit.date && initialVisit.time) {
        setSelectedDate(initialVisit.date)
        setSelectedTime(initialVisit.time)
      } else {
        setSelectedDate(formatDateISO(new Date()))
        setSelectedTime('')
      }
      setTourName('')
    } else {
      setSelectedDate(formatDateISO(new Date()))
      setSelectedTime('')
      setTourName('')
    }

    const items: TourItem[] = []
    const addedIds = new Set<string>()

    for (const property of visitProperties) {
      if (!addedIds.has(property.id)) {
        items.push({
          propertyId: property.id,
          property,
          included: preSelectedIds.has(property.id),
        })
        addedIds.add(property.id)
      }
    }

    setTourItems(items)
    setWeekOffset(0)
    setToasts([])
  }, [isOpen, initialVisit, initialTour, visitProperties])

  /* ─── Body scroll lock + Escape ─── */
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => { document.body.style.overflow = '' }
  }, [isOpen])

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    if (isOpen) window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [isOpen, onClose])

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === overlayRef.current) onClose()
  }

  /* ─── Toggle inclusion with max 3 validation ─── */
  const toggleItem = useCallback((idx: number) => {
    setTourItems((prev) => {
      const item = prev[idx]
      if (!item.included) {
        // Trying to include — check max
        const currentCount = prev.filter((i) => i.included).length
        if (currentCount >= MAX_TOUR_ITEMS) {
          addToast('error', `Você não pode selecionar mais de ${MAX_TOUR_ITEMS} imóveis para uma visita`)
          return prev
        }
      }
      return prev.map((it, i) => i === idx ? { ...it, included: !it.included } : it)
    })
  }, [addToast])

  /* ─── Drag handlers for reorder ─── */
  const handleDragStart = useCallback((idx: number, e: React.PointerEvent) => {
    setDragIndex(idx)
    dragStartY.current = e.clientY
    ;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)
  }, [])

  const handleDragMove = useCallback((e: React.PointerEvent) => {
    if (dragIndex === null) return
    const dy = e.clientY - dragStartY.current
    const itemHeight = 72
    const offset = Math.round(dy / itemHeight)
    const targetIndex = Math.max(0, Math.min(tourItems.length - 1, dragIndex + offset))
    setDragOverIndex(targetIndex)
  }, [dragIndex, tourItems.length])

  const handleDragEnd = useCallback(() => {
    if (dragIndex !== null && dragOverIndex !== null && dragIndex !== dragOverIndex) {
      setTourItems((prev) => {
        const newItems = [...prev]
        const [removed] = newItems.splice(dragIndex, 1)
        newItems.splice(dragOverIndex, 0, removed)
        return newItems
      })
    }
    setDragIndex(null)
    setDragOverIndex(null)
  }, [dragIndex, dragOverIndex])

  /* ─── Included properties for the map ─── */
  const includedProperties = useMemo(
    () => tourItems.filter((item) => item.included).map((item) => item.property),
    [tourItems]
  )

  /* ─── Submit with validation ─── */
  const handleSchedule = useCallback(() => {
    const propertyIds = tourItems.filter((item) => item.included).map((item) => item.propertyId)

    if (propertyIds.length === 0) {
      addToast('error', 'Você precisa selecionar ao menos um imóvel para agendar uma visita')
      return
    }
    if (!selectedDate || !selectedTime) {
      addToast('error', 'Selecione uma data e horário para agendar')
      return
    }

    onSchedule({
      tourName: tourName || 'Meu roteiro',
      date: selectedDate,
      time: selectedTime,
      propertyIds,
    })
    addToast('success', 'Visita agendada com sucesso')
    setTimeout(() => onClose(), 800)
  }, [tourItems, selectedDate, selectedTime, tourName, onSchedule, onClose, addToast])

  if (!isOpen) return null

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center px-4"
      onClick={handleOverlayClick}
    >
      <div className="bg-white rounded-3xl sm:max-w-[920px] w-full max-h-[90vh] flex flex-col relative">
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-8 pt-6 sm:pt-8 pb-4">
          <h2 className="font-manrope font-bold text-lg sm:text-xl text-[#1a1a1a]">
            Agendar roteiro de visita
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 flex items-center justify-center rounded-full bg-[#f2f2f2] hover:bg-[#e5e5e5] transition-colors text-[#595959]"
            aria-label="Fechar"
          >
            <Dismiss24Regular className="w-5 h-5" />
          </button>
        </div>

        {/* Content — stacked on mobile, 3 columns on desktop */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-8 pb-4">
          <div className="flex flex-col sm:flex-row gap-6">
            {/* ── Column 1: Date + Time ── */}
            <div className="w-full sm:w-[260px] shrink-0 flex flex-col gap-6">
              {/* Date picker */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="font-manrope font-semibold text-sm text-[#1a1a1a]">
                    Escolha a data
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setWeekOffset((w) => Math.max(0, w - 1))}
                      className="size-7 flex items-center justify-center rounded-full hover:bg-[#f2f2f2] text-[#595959] transition-colors"
                    >
                      <ChevronLeft20Regular className="size-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setWeekOffset((w) => w + 1)}
                      className="size-7 flex items-center justify-center rounded-full hover:bg-[#f2f2f2] text-[#595959] transition-colors"
                    >
                      <ChevronRight20Regular className="size-4" />
                    </button>
                  </div>
                </div>
                <div className="flex gap-2">
                  {visibleDates.map((date) => {
                    const iso = formatDateISO(date)
                    const isSelected = selectedDate === iso
                    return (
                      <button
                        key={iso}
                        type="button"
                        onClick={() => {
                          setSelectedDate(iso)
                          // Clear time if switching to today and selected time is past
                          const todayISO = formatDateISO(new Date())
                          if (iso === todayISO && selectedTime) {
                            const [slotH] = selectedTime.split(':').map(Number)
                            const now = new Date()
                            if ((slotH + 1) <= now.getHours()) {
                              setSelectedTime('')
                            }
                          }
                        }}
                        className={`flex-1 flex flex-col items-center py-4 rounded-xl font-manrope transition-colors ${
                          isSelected
                            ? 'bg-[#298ee6] text-white'
                            : 'border border-[#e8e8e8] text-[#1a1a1a] hover:bg-[#f2f2f2]'
                        }`}
                      >
                        <span className={`text-sm font-medium ${isSelected ? 'text-white/80' : 'text-[#808080]'}`}>
                          {WEEKDAY_ABBR[date.getDay()]}
                        </span>
                        <span className="text-2xl font-bold leading-tight mt-1">{date.getDate()}</span>
                        <span className={`text-xs mt-0.5 ${isSelected ? 'text-white/80' : 'text-[#808080]'}`}>
                          {MONTH_ABBR[date.getMonth()]}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Time slots */}
              <div>
                <span className="font-manrope font-bold text-base text-[#1a1a1a] block mb-3">
                  Selecione o melhor horário
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {TIME_SLOTS.map((time) => {
                    const isSelected = selectedTime === time
                    // Disable past time slots for today
                    const todayISO = formatDateISO(new Date())
                    const isToday = selectedDate === todayISO
                    const [slotH] = time.split(':').map(Number)
                    const now = new Date()
                    const isPast = isToday && (slotH + 1) <= now.getHours()
                    return (
                      <button
                        key={time}
                        type="button"
                        onClick={() => !isPast && setSelectedTime(time)}
                        disabled={isPast}
                        className={`py-3 rounded-xl font-manrope text-sm font-medium transition-colors ${
                          isPast
                            ? 'border border-[#e8e8e8] text-[#d8d8d8] cursor-not-allowed'
                            : isSelected
                              ? 'bg-[#298ee6] text-white'
                              : 'border border-[#e8e8e8] text-[#595959] hover:border-[#298ee6] hover:text-[#298ee6]'
                        }`}
                      >
                        {time}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* ── Column 2: Tour items ── */}
            <div className="flex-1 min-w-0 flex flex-col gap-4 sm:border-x border-t sm:border-t-0 border-[#f2f2f2] pt-6 sm:pt-0 sm:px-6">
              {/* Tour name */}
              <div className="border border-[#e8e8e8] rounded-xl px-4 py-3">
                <label className="block font-manrope text-[10px] text-[#808080] mb-0.5">
                  Nome do tour
                </label>
                <input
                  type="text"
                  value={tourName}
                  onChange={(e) => setTourName(e.target.value)}
                  placeholder="Casas de condomínio"
                  className="w-full font-manrope text-sm text-[#1a1a1a] bg-transparent outline-none placeholder:text-[#b0b0b0]"
                />
              </div>

              {/* Tour items list */}
              <div
                className="flex flex-col gap-1 max-h-[340px] overflow-y-auto"
                onPointerMove={handleDragMove}
                onPointerUp={handleDragEnd}
              >
                {tourItems.map((item, idx) => {
                  const isDragging = dragIndex === idx
                  const isDropTarget = dragOverIndex === idx && dragIndex !== idx
                  const { property } = item

                  return (
                    <div
                      key={item.propertyId}
                      ref={(el) => { itemRefs.current[idx] = el }}
                      className={`flex items-center gap-3 p-2.5 rounded-xl transition-all ${
                        isDragging ? 'opacity-50 shadow-lg bg-[#f2f2f2]' : ''
                      } ${isDropTarget ? 'border-t-2 border-[#298ee6]' : ''}`}
                    >
                      {/* Drag handle */}
                      <button
                        type="button"
                        className="flex-shrink-0 cursor-grab active:cursor-grabbing text-[#b0b0b0] hover:text-[#808080] touch-none"
                        onPointerDown={(e) => handleDragStart(idx, e)}
                      >
                        <DragHandleIcon className="size-5" />
                      </button>

                      {/* Checkbox */}
                      <button
                        type="button"
                        onClick={() => toggleItem(idx)}
                        className="flex-shrink-0"
                      >
                        {item.included ? (
                          <CheckboxCheckedIcon className="size-5" />
                        ) : (
                          <CheckboxUncheckedIcon className="size-5" />
                        )}
                      </button>

                      {/* Property info */}
                      <div className="min-w-0 flex-1">
                        <p className="font-manrope font-bold text-xs text-[#1a1a1a] truncate">
                          {property.title}
                        </p>
                        <p className="font-manrope text-[10px] text-[#808080] truncate">
                          {property.address}, {property.neighborhood}
                        </p>
                        <div className="flex items-center gap-2.5 mt-1">
                          <div className="flex items-center gap-0.5">
                            <AreaIcon className="size-3 text-[#808080]" />
                            <span className="font-manrope text-[10px] text-[#808080]">{property.area} m²</span>
                          </div>
                          {property.bedrooms > 0 && (
                            <div className="flex items-center gap-0.5">
                              <BedroomIcon className="size-3 text-[#808080]" />
                              <span className="font-manrope text-[10px] text-[#808080]">{property.bedrooms}</span>
                            </div>
                          )}
                          {property.bathrooms > 0 && (
                            <div className="flex items-center gap-0.5">
                              <BathroomIcon className="size-3 text-[#808080]" />
                              <span className="font-manrope text-[10px] text-[#808080]">{property.bathrooms}</span>
                            </div>
                          )}
                          {property.parking > 0 && (
                            <div className="flex items-center gap-0.5">
                              <ParkingIcon className="size-3 text-[#808080]" />
                              <span className="font-manrope text-[10px] text-[#808080]">{property.parking}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* ── Column 3: Map (hidden on mobile) ── */}
            <div className="hidden sm:block w-[260px] shrink-0">
              <TourMapView properties={includedProperties} />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-5 sm:px-8 py-5 border-t border-[#f2f2f2]">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-3 rounded-xl font-manrope text-sm font-semibold text-[#595959] hover:bg-[#f2f2f2] transition-colors"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSchedule}
            className="px-8 py-3 rounded-xl bg-[#298ee6] text-white font-manrope text-sm font-semibold hover:bg-[#2180d0] transition-colors"
          >
            Agendar
          </button>
        </div>

        {/* Toast notifications */}
        {toasts.length > 0 && (
          <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[100] flex flex-col gap-2 items-center">
            {toasts.map((toast) => (
              <div
                key={toast.id}
                className="flex items-center gap-3 px-5 py-3.5 rounded-2xl bg-[#404040]/90 backdrop-blur-sm shadow-xl min-w-[320px] max-w-[480px]"
                style={{ animation: 'toast-in 0.3s ease-out' }}
              >
                {toast.type === 'success' ? <ToastSuccessIcon /> : <ToastErrorIcon />}
                <span className="font-manrope text-sm text-white font-medium flex-1">
                  {toast.message}
                </span>
                <button
                  type="button"
                  onClick={() => removeToast(toast.id)}
                  className="flex-shrink-0 text-white/60 hover:text-white transition-colors"
                >
                  <Dismiss16Regular className="size-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Toast animation */}
      <style>{`
        @keyframes toast-in {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  )
}
