'use client'

import { useState, useEffect, useRef } from 'react'
import {
  Dismiss24Regular,
  CalendarCheckmark20Regular,
} from '@fluentui/react-icons'
import { AreaIcon, BedroomIcon, BathroomIcon, ParkingIcon } from '@/presentation/components/icons/PropertyIcons'
import type { IVisit } from '@/domain/models'

interface CancelVisitModalProps {
  isOpen: boolean
  visit: IVisit | null
  tourVisits?: IVisit[]
  onClose: () => void
  onConfirm: (visitId: string, reason: string) => void
}

function formatVisitDate(dateStr: string): string {
  const date = new Date(dateStr + 'T00:00:00')
  return date.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })
}

function formatTimeRange(time: string): string {
  const [h, m] = time.split(':').map(Number)
  const start = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
  const endH = h + 1
  const end = `${String(endH).padStart(2, '0')}:${String(m).padStart(2, '0')}`
  return `Das ${start} até ${end}`
}

export const CancelVisitModal = ({
  isOpen,
  visit,
  tourVisits,
  onClose,
  onConfirm,
}: CancelVisitModalProps) => {
  const overlayRef = useRef<HTMLDivElement>(null)
  const [reason, setReason] = useState('')

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
      setReason('')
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

  if (!isOpen || !visit) return null

  const { agent } = visit
  // If tour visits are provided, show all properties; otherwise just the single visit's property
  const propertiesToShow = tourVisits && tourVisits.length > 1
    ? tourVisits.map((v) => v.property)
    : [visit.property]

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center px-4"
      onClick={handleOverlayClick}
    >
      <div className="bg-white rounded-3xl max-w-[520px] w-full max-h-[85vh] flex flex-col relative">
        <div className="p-8 pb-0">
          {/* Close button */}
          <button
            type="button"
            onClick={onClose}
            className="absolute top-5 right-5 w-9 h-9 flex items-center justify-center rounded-full bg-[#f2f2f2] hover:bg-[#e5e5e5] transition-colors text-[#595959]"
            aria-label="Fechar"
          >
            <Dismiss24Regular className="w-5 h-5" />
          </button>

          {/* Title */}
          <h2 className="font-manrope font-bold text-xl text-[#1a1a1a] mb-6">
            {propertiesToShow.length > 1 ? 'Cancelar roteiro de visita' : 'Cancelar visita no imóvel'}
          </h2>

          {/* Date & time */}
          <div className="flex items-center gap-3 mb-5">
            <div className="size-10 rounded-full bg-[#f2f2f2] flex items-center justify-center flex-shrink-0">
              <CalendarCheckmark20Regular className="size-5 text-[#298ee6]" />
            </div>
            <div>
              <p className="font-manrope font-semibold text-sm text-[#1a1a1a]">
                {formatVisitDate(visit.date)}
              </p>
              <p className="font-manrope text-xs text-[#808080]">
                {formatTimeRange(visit.time)}
              </p>
            </div>
          </div>

          {/* Agent info */}
          <div className="flex items-center gap-3 mb-5">
            <img
              src={agent.photo}
              alt={agent.name}
              className="size-10 rounded-full bg-[#f2f2f2] flex-shrink-0 object-cover"
            />
            <div>
              <p className="font-manrope font-semibold text-sm text-[#1a1a1a]">
                {agent.name}
              </p>
              <p className="font-manrope text-xs text-[#808080]">
                {agent.creci}
              </p>
            </div>
          </div>
        </div>

        {/* Property mini cards — scrollable if many */}
        <div className="px-8 overflow-y-auto flex-1">
          <div className="flex flex-col gap-3 mb-5">
            {propertiesToShow.map((property) => (
              <div key={property.id} className="flex items-start gap-3 p-3 rounded-2xl border border-[#e8e8e8]">
                <img
                  src={property.image}
                  alt={property.title}
                  className="w-16 h-16 rounded-xl object-cover flex-shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-manrope font-bold text-sm text-[#1a1a1a] truncate">
                    {property.title}
                  </p>
                  <p className="font-manrope text-xs text-[#808080] truncate mb-1.5">
                    {property.address}, {property.neighborhood}
                  </p>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1">
                      <AreaIcon className="size-3.5 text-[#595959]" />
                      <span className="font-manrope text-[11px] text-[#595959]">{property.area} m²</span>
                    </div>
                    {property.bedrooms > 0 && (
                      <div className="flex items-center gap-1">
                        <BedroomIcon className="size-3.5 text-[#595959]" />
                        <span className="font-manrope text-[11px] text-[#595959]">{property.bedrooms}</span>
                      </div>
                    )}
                    {property.bathrooms > 0 && (
                      <div className="flex items-center gap-1">
                        <BathroomIcon className="size-3.5 text-[#595959]" />
                        <span className="font-manrope text-[11px] text-[#595959]">{property.bathrooms}</span>
                      </div>
                    )}
                    {property.parking > 0 && (
                      <div className="flex items-center gap-1">
                        <ParkingIcon className="size-3.5 text-[#595959]" />
                        <span className="font-manrope text-[11px] text-[#595959]">{property.parking}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Reason textarea */}
          <div className="mb-6">
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Qual motivo de cancelar a visita?"
              className="w-full border border-[#d8d8d8] rounded-2xl px-4 py-3 font-manrope text-sm text-[#1a1a1a] placeholder:text-[#b0b0b0] resize-none h-24 outline-none focus:border-[#298ee6] transition-colors"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 px-8 pb-8">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-3 rounded-xl font-manrope text-sm font-semibold text-[#595959] hover:bg-[#f2f2f2] transition-colors"
          >
            Fechar
          </button>
          <button
            type="button"
            onClick={() => onConfirm(visit.id, reason)}
            className="px-6 py-3 rounded-xl bg-[#298ee6] font-manrope text-sm font-semibold text-white hover:bg-[#2180d0] transition-colors"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  )
}
