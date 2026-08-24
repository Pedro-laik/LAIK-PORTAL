'use client'

import { useEffect, useRef, useMemo } from 'react'
import {
  Dismiss24Regular,
  CalendarCheckmark20Regular,
  Add20Regular,
  Subtract20Regular,
} from '@fluentui/react-icons'
import { AreaIcon, BedroomIcon, BathroomIcon, ParkingIcon } from '@/presentation/components/icons/PropertyIcons'
import type { IVisit, ITour, IProperty } from '@/domain/models'

/* ─── Calendar icon with checkmark ─── */
const CalendarBadgeIcon = () => (
  <div className="relative">
    <CalendarCheckmark20Regular className="size-8 text-[#595959]" />
    <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#298ee6] flex items-center justify-center">
      <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
        <path d="M1.5 4.5L3 6L6.5 2.5" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  </div>
)

/* ─── Simulated mini-map ─── */
const SummaryMapView = ({ properties }: { properties: IProperty[] }) => {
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
      {/* Grid lines */}
      <div className="absolute inset-0">
        {[20, 40, 60, 80].map((pct) => (
          <div key={`h-${pct}`} className="absolute w-full" style={{ top: `${pct}%`, height: 1, backgroundColor: 'rgba(255,255,255,0.4)' }} />
        ))}
        {[20, 40, 60, 80].map((pct) => (
          <div key={`v-${pct}`} className="absolute h-full" style={{ left: `${pct}%`, width: 1, backgroundColor: 'rgba(255,255,255,0.4)' }} />
        ))}
      </div>

      {/* Route line */}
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

      {/* Numbered pins */}
      {withCoords.map((prop, idx) => {
        const pos = toPos(prop.latitude!, prop.longitude!)
        return (
          <div
            key={prop.id}
            className="absolute flex items-center justify-center"
            style={{ left: `${pos.x}%`, top: `${pos.y}%`, transform: 'translate(-50%, -50%)' }}
          >
            <div className="w-10 h-10 rounded-full bg-[#298ee6] text-white flex items-center justify-center font-manrope font-bold text-sm shadow-md">
              {idx + 1}
            </div>
          </div>
        )
      })}

      {/* Zoom controls */}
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

/* ─── Types ─── */
interface TourSummaryModalProps {
  isOpen: boolean
  onClose: () => void
  tourName: string
  date: string
  time: string
  visits: IVisit[]
}

function formatVisitDate(dateStr: string): string {
  if (!dateStr) return ''
  const date = new Date(dateStr + 'T00:00:00')
  return date.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })
}

function formatTimeRange(time: string): string {
  if (!time) return ''
  const [h, m] = time.split(':').map(Number)
  const start = `${String(h).padStart(2, '0')}:${String(m || 0).padStart(2, '0')}`
  const endH = h + 1
  const end = `${String(endH).padStart(2, '0')}:${String(m || 0).padStart(2, '0')}`
  return `Das ${start} até ${end}`
}

/* ═══════════════════════════════════════════
   TOUR SUMMARY MODAL
   ═══════════════════════════════════════════ */

export const TourSummaryModal = ({
  isOpen,
  onClose,
  tourName,
  date,
  time,
  visits,
}: TourSummaryModalProps) => {
  const overlayRef = useRef<HTMLDivElement>(null)

  const properties = useMemo(
    () => visits.map((v) => v.property),
    [visits]
  )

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

  if (!isOpen || visits.length === 0) return null

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center px-4"
      onClick={handleOverlayClick}
    >
      <div className="bg-white rounded-3xl max-w-[780px] w-full max-h-[85vh] flex flex-col relative">
        {/* Header */}
        <div className="flex items-center justify-between px-8 pt-8 pb-4">
          <h2 className="font-manrope font-bold text-xl text-[#1a1a1a]">
            Resumo da visita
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

        {/* Content — 2 columns */}
        <div className="flex-1 overflow-y-auto px-8 pb-8">
          <div className="flex gap-6">
            {/* Left column: tour info + property list */}
            <div className="flex-1 min-w-0 flex flex-col gap-5">
              {/* Tour name */}
              <h3 className="font-manrope font-bold text-lg text-[#1a1a1a]">
                {tourName}
              </h3>

              {/* Date/time */}
              <div className="flex items-center gap-3">
                <CalendarBadgeIcon />
                <div>
                  <p className="font-manrope font-semibold text-sm text-[#1a1a1a]">
                    {formatVisitDate(date)}
                  </p>
                  <p className="font-manrope text-xs text-[#808080]">
                    {formatTimeRange(time)}
                  </p>
                </div>
              </div>

              {/* Property list */}
              <div className="flex flex-col gap-4">
                {visits.map((visit) => {
                  const { property } = visit
                  return (
                    <div key={visit.id} className="flex flex-col gap-1">
                      <p className="font-manrope font-bold text-sm text-[#1a1a1a]">
                        {property.title}
                      </p>
                      <p className="font-manrope text-xs text-[#808080]">
                        {property.address}
                      </p>
                      <div className="flex items-center gap-3 mt-1">
                        <div className="flex items-center gap-1">
                          <AreaIcon className="size-3.5 text-[#808080]" />
                          <span className="font-manrope text-[11px] text-[#808080]">{property.area} m²</span>
                        </div>
                        {property.bedrooms > 0 && (
                          <div className="flex items-center gap-1">
                            <BedroomIcon className="size-3.5 text-[#808080]" />
                            <span className="font-manrope text-[11px] text-[#808080]">{property.bedrooms}</span>
                          </div>
                        )}
                        {property.bathrooms > 0 && (
                          <div className="flex items-center gap-1">
                            <BathroomIcon className="size-3.5 text-[#808080]" />
                            <span className="font-manrope text-[11px] text-[#808080]">{property.bathrooms}</span>
                          </div>
                        )}
                        {property.parking > 0 && (
                          <div className="flex items-center gap-1">
                            <ParkingIcon className="size-3.5 text-[#808080]" />
                            <span className="font-manrope text-[11px] text-[#808080]">{property.parking}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Right column: Map */}
            <div className="w-[320px] shrink-0 h-[360px]">
              <SummaryMapView properties={properties} />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
