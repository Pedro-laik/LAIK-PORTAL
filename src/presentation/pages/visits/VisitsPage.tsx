'use client'

import { useState, useMemo, useCallback, useEffect } from 'react'
import Link from 'next/link'
import {
  Location16Regular,
  Calendar16Regular,
  Delete16Regular,
  CalendarAdd20Regular,
} from '@fluentui/react-icons'
import { ToggleTabs, LyaFloatingBar } from '@/presentation/components'
import { MOCK_PROPERTIES, MOCK_AGENTS } from '@/infra/mocks'
import type { IVisit, ITour } from '@/domain/models'
import { usePropertyActions } from '@/presentation/contexts/PropertyActionsContext'
import { CancelVisitModal, DeleteVisitModal, ScheduleTourModal, TourSummaryModal } from './components'

type TabKey = 'Agendados' | 'Concluidos'

const TABS: string[] = ['Agendados', 'Concluidos']

/* ─── Formatters ─── */

function formatVisitDate(dateStr: string): string {
  if (!dateStr) return 'Sem data definida'
  const date = new Date(dateStr + 'T00:00:00')
  return date.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })
}

function formatTimeRange(time: string): string {
  if (!time) return 'Horário a definir'
  const [h, m] = time.split(':').map(Number)
  const start = `${String(h).padStart(2, '0')}:${String(m || 0).padStart(2, '0')}`
  const endH = h + 1
  const end = `${String(endH).padStart(2, '0')}:${String(m || 0).padStart(2, '0')}`
  return `Das ${start} até ${end}`
}

/** Check if a visit's scheduled date+time has already passed */
function isScheduleExpired(dateStr: string, timeStr: string): boolean {
  if (!dateStr || !timeStr) return false
  const [h] = timeStr.split(':').map(Number)
  const scheduled = new Date(dateStr + 'T00:00:00')
  scheduled.setHours(h + 1, 0, 0, 0) // End of the visit slot
  return new Date() > scheduled
}

/** Overlay label for the card image */
function getOverlayLabel(visit: IVisit, _isDraft?: boolean, isCompleted?: boolean): string | null {
  const { property } = visit
  if (property.sold) return 'VENDIDO'
  if (property.rented) return 'ALUGADO'
  if (isCompleted) return 'VISITA REALIZADA'
  return null
}

function shouldGrayscale(visit: IVisit, _isDraft?: boolean, isCompleted?: boolean): boolean {
  return !!(isCompleted || visit.property.sold || visit.property.rented)
}

/* ─── WhatsApp SVG Icon ─── */
const WhatsAppIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
  </svg>
)

/* ─── Tour Icon (stacked layers) ─── */
const TourIcon = () => (
  <svg className="text-[#1a1a1a]" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 2L2 7l10 5 10-5-10-5z" />
    <path d="M2 17l10 5 10-5" />
    <path d="M2 12l10 5 10-5" />
  </svg>
)

/* ═══════════════════════════════════════════
   TOUR CARD
   ═══════════════════════════════════════════ */

interface TourCardData {
  tour: ITour
  visits: IVisit[]
}

const TourCard = ({
  tourData,
  isCompleted,
  onDelete,
  onRescheduleTour,
  onClickCard,
}: {
  tourData: TourCardData
  isCompleted?: boolean
  onDelete?: (visit: IVisit, allTourVisits?: IVisit[]) => void
  onRescheduleTour?: (tour: ITour, visits: IVisit[]) => void
  onClickCard?: (tourData: TourCardData) => void
}) => {
  const { tour, visits } = tourData
  const images = visits.map((v) => v.property.image)
  const firstVisit = visits[0]
  const hasSchedule = !!tour.date && !!tour.time
  const expired = hasSchedule && isScheduleExpired(tour.date, tour.time)
  const grayscale = !!isCompleted

  // Card states:
  // - Draft (no schedule): show "Agendar visita" button
  // - Scheduled & not expired: no action button, clickable card → summary
  // - Scheduled & expired: show "Reagendar" button
  // - Completed: grayscale + "Agendar visita" button

  const showAgendarButton = !hasSchedule && !isCompleted
  const showReagendarButton = hasSchedule && expired && !isCompleted
  const showActionButton = showAgendarButton || showReagendarButton || isCompleted
  const isClickable = hasSchedule && !expired && !isCompleted

  return (
    <div className="flex flex-col">
      {/* Photo collage */}
      <div
        className={`relative rounded-2xl overflow-hidden aspect-[4/3] mb-3 ${isClickable ? 'cursor-pointer hover:opacity-90 transition-opacity' : ''}`}
        onClick={isClickable ? () => onClickCard?.(tourData) : undefined}
      >
        {images.length >= 3 ? (
          <div className={`absolute inset-0 flex gap-1 ${grayscale ? 'grayscale' : ''}`}>
            <div className="flex-1 relative">
              <img src={images[0]} alt="" className="absolute inset-0 w-full h-full object-cover" />
            </div>
            <div className="w-[40%] flex flex-col gap-1">
              <div className="flex-1 relative">
                <img src={images[1]} alt="" className="absolute inset-0 w-full h-full object-cover" />
              </div>
              <div className="flex-1 relative">
                <img src={images[2]} alt="" className="absolute inset-0 w-full h-full object-cover" />
              </div>
            </div>
          </div>
        ) : images.length === 2 ? (
          <div className={`absolute inset-0 flex gap-1 ${grayscale ? 'grayscale' : ''}`}>
            <div className="flex-1 relative">
              <img src={images[0]} alt="" className="absolute inset-0 w-full h-full object-cover" />
            </div>
            <div className="flex-1 relative">
              <img src={images[1]} alt="" className="absolute inset-0 w-full h-full object-cover" />
            </div>
          </div>
        ) : (
          <img src={images[0] || ''} alt="" className={`absolute inset-0 w-full h-full object-cover ${grayscale ? 'grayscale' : ''}`} />
        )}

        {/* Delete button */}
        {onDelete && !isCompleted && (
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onDelete(firstVisit, visits) }}
            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/80 backdrop-blur-sm flex items-center justify-center hover:bg-white transition-colors z-10"
          >
            <Delete16Regular className="size-4 text-[#595959]" />
          </button>
        )}

        {/* Completed overlay */}
        {isCompleted && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/30 z-[5]">
            <span className="font-black text-lg text-white tracking-wider">VISITA REALIZADA</span>
          </div>
        )}
      </div>

      {/* Tour name + count */}
      <div
        className={`flex items-start gap-2 mb-2 ${isClickable ? 'cursor-pointer hover:opacity-80' : ''}`}
        onClick={isClickable ? () => onClickCard?.(tourData) : undefined}
      >
        <div className="mt-0.5 flex-shrink-0">
          <TourIcon />
        </div>
        <div className="min-w-0">
          <p className="font-manrope font-bold text-sm leading-5 tracking-[-0.2px] text-[#1a1a1a] truncate">
            {tour.name}
          </p>
          <p className="font-manrope font-medium text-xs leading-4 text-[#808080]">
            {visits.length} imóveis
          </p>
        </div>
      </div>

      {/* Completed: single "Agendar visita" button */}
      {isCompleted ? (
        <button
          type="button"
          onClick={() => onRescheduleTour?.(tour, visits)}
          className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-[#298ee6] text-white font-manrope text-sm font-semibold hover:bg-[#2180d0] transition-colors"
        >
          <CalendarAdd20Regular className="size-5" />
          Agendar visita
        </button>
      ) : showActionButton ? (
        /* Draft or expired: show action button */
        <button
          type="button"
          onClick={() => onRescheduleTour?.(tour, visits)}
          className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-[#298ee6] text-white font-manrope text-sm font-semibold hover:bg-[#2180d0] transition-colors"
        >
          <CalendarAdd20Regular className="size-5" />
          {showReagendarButton ? 'Reagendar' : 'Agendar visita'}
        </button>
      ) : (
        /* Scheduled & not expired: show date + agent info, no action button */
        <>
          <div className="flex items-center gap-2 mb-3">
            <Calendar16Regular className="size-4 text-[#595959] flex-shrink-0" />
            <div className="min-w-0">
              <span className="font-manrope text-xs font-medium text-[#1a1a1a] block leading-4">
                {formatVisitDate(tour.date)}
              </span>
              <span className="font-manrope text-[11px] text-[#808080] block leading-4">
                {formatTimeRange(tour.time)}
              </span>
            </div>
          </div>

          {/* Agent row */}
          <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#f2f2f2]">
            <div className="flex items-center gap-2 min-w-0">
              <img
                src={firstVisit.agent.photo}
                alt={firstVisit.agent.name}
                className="size-8 rounded-full bg-[#f2f2f2] flex-shrink-0 object-cover"
              />
              <div className="min-w-0">
                <p className="font-manrope text-xs font-semibold text-[#1a1a1a] truncate">
                  {firstVisit.agent.name}
                </p>
                <p className="font-manrope text-[10px] text-[#808080] truncate">
                  {firstVisit.agent.creci}
                </p>
              </div>
            </div>
            <a
              href={`https://wa.me/${firstVisit.agent.whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{ backgroundColor: '#25d366' }}
              className="flex-shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-full text-white font-manrope text-xs font-semibold hover:opacity-90 transition-opacity"
            >
              <WhatsAppIcon />
              WhatsApp
            </a>
          </div>
        </>
      )}
    </div>
  )
}

/* ═══════════════════════════════════════════
   VISIT CARD (individual, not in a tour)
   ═══════════════════════════════════════════ */

interface VisitCardProps {
  visit: IVisit
  isDraft?: boolean
  isCompleted?: boolean
  onDelete?: (visit: IVisit) => void
  onReschedule?: (visit: IVisit) => void
  onClickCard?: (visit: IVisit) => void
}

const VisitCard = ({ visit, isDraft, isCompleted, onDelete, onReschedule, onClickCard }: VisitCardProps) => {
  const { property, agent } = visit
  const hasSchedule = !!visit.date && !!visit.time
  const expired = hasSchedule && isScheduleExpired(visit.date, visit.time)
  const overlayLabel = getOverlayLabel(visit, isDraft, isCompleted)
  const grayscale = shouldGrayscale(visit, isDraft, isCompleted)

  // Card states:
  // - Draft (no schedule): show "Agendar visita" button
  // - Scheduled & not expired: no action button, clickable card → summary
  // - Scheduled & expired: show "Reagendar" button
  // - Completed: grayscale + "Agendar visita" button
  const showAgendarButton = isDraft && !isCompleted
  const showReagendarButton = hasSchedule && expired && !isCompleted
  const showActionButton = showAgendarButton || showReagendarButton
  const isClickable = hasSchedule && !expired && !isCompleted && !isDraft

  return (
    <div className="flex flex-col">
      {/* Property image */}
      <div
        className={`relative rounded-2xl overflow-hidden aspect-[4/3] mb-3 ${isClickable ? 'cursor-pointer hover:opacity-90 transition-opacity' : ''}`}
        onClick={isClickable ? () => onClickCard?.(visit) : undefined}
      >
        <img
          src={property.image}
          alt={property.title}
          className={`absolute inset-0 w-full h-full object-cover ${grayscale ? 'grayscale' : ''}`}
        />

        {/* Delete button */}
        {onDelete && !isCompleted && (
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onDelete(visit) }}
            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/80 backdrop-blur-sm flex items-center justify-center hover:bg-white transition-colors z-10"
          >
            <Delete16Regular className="size-4 text-[#595959]" />
          </button>
        )}

        {/* Selo de estado — pedido Abyara 05/08/2026 (Ygor: "em Minhas visitas
            colocar os imóveis add como Aguardando ou Adicionados").
            Sem ele, o imóvel que a pessoa só adicionou ficava igual ao que já tem
            visita marcada, e o rodapé dizia "Visita pendente" — que soa como
            visita já combinada esperando confirmação. */}
        {isDraft && !isCompleted && !hasSchedule && (
          <span className="absolute top-3 left-3 z-10 rounded-full bg-white/90 backdrop-blur-sm px-3 py-1 font-manrope text-[11px] font-semibold text-[#1a1a1a] shadow-sm">
            Adicionado
          </span>
        )}
        {hasSchedule && !expired && !isCompleted && (
          <span className="absolute top-3 left-3 z-10 rounded-full bg-[#298ee6] px-3 py-1 font-manrope text-[11px] font-semibold text-white shadow-sm">
            Aguardando visita
          </span>
        )}

        {/* Status overlay */}
        {overlayLabel && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/30 z-[5]">
            <span className="font-black text-lg text-white tracking-wider">{overlayLabel}</span>
          </div>
        )}
      </div>

      {/* Property info */}
      <Link href={`/imovel/${property.id}`} className="flex items-start gap-2 mb-2 hover:opacity-80 transition-opacity">
        <Location16Regular className="size-4 text-[#808080] flex-shrink-0 mt-0.5" />
        <div className="min-w-0">
          <p className="font-manrope font-bold text-sm leading-5 tracking-[-0.2px] text-[#1a1a1a] truncate">
            {property.title}
          </p>
          <p className="font-manrope font-medium text-xs leading-4 text-[#808080] truncate">
            {property.address}, {property.neighborhood}
          </p>
        </div>
      </Link>

      {/* Completed: single "Agendar visita" button */}
      {isCompleted ? (
        <button
          type="button"
          onClick={() => onReschedule?.(visit)}
          className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-[#298ee6] text-white font-manrope text-sm font-semibold hover:bg-[#2180d0] transition-colors"
        >
          <CalendarAdd20Regular className="size-5" />
          Agendar visita
        </button>
      ) : showActionButton ? (
        /* Draft or expired: show action button + date if exists */
        <>
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2 min-w-0">
              <Calendar16Regular className="size-4 text-[#595959] flex-shrink-0" />
              <div className="min-w-0">
                {hasSchedule ? (
                  <>
                    <span className="font-manrope text-xs font-medium text-[#1a1a1a] block leading-4">
                      {formatVisitDate(visit.date)}
                    </span>
                    <span className="font-manrope text-[11px] text-[#808080] block leading-4">
                      {formatTimeRange(visit.time)}
                    </span>
                  </>
                ) : (
                  <span className="font-manrope text-xs font-medium text-[#808080] block leading-4">
                    Aguardando agendamento
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onReschedule?.(visit)}
              className="flex-shrink-0 px-4 py-2 rounded-xl bg-[#298ee6] text-white font-manrope text-xs font-semibold hover:bg-[#2180d0] transition-colors"
            >
              {showReagendarButton ? 'Reagendar' : 'Agendar visita'}
            </button>
          </div>

          {/* Agent row for expired (has agent context) */}
          {showReagendarButton && (
            <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#f2f2f2]">
              <div className="flex items-center gap-2 min-w-0">
                <img src={agent.photo} alt={agent.name} className="size-8 rounded-full bg-[#f2f2f2] flex-shrink-0 object-cover" />
                <div className="min-w-0">
                  <p className="font-manrope text-xs font-semibold text-[#1a1a1a] truncate">{agent.name}</p>
                  <p className="font-manrope text-[10px] text-[#808080] truncate">{agent.creci}</p>
                </div>
              </div>
              <a
                href={`https://wa.me/${agent.whatsapp}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{ backgroundColor: '#25d366' }}
                className="flex-shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-full text-white font-manrope text-xs font-semibold hover:opacity-90 transition-opacity"
              >
                <WhatsAppIcon />
                WhatsApp
              </a>
            </div>
          )}
        </>
      ) : (
        /* Scheduled & not expired: show info only, no action button */
        <>
          <div className="flex items-center gap-2 mb-3">
            <Calendar16Regular className="size-4 text-[#595959] flex-shrink-0" />
            <div className="min-w-0">
              <span className="font-manrope text-xs font-medium text-[#1a1a1a] block leading-4">
                {formatVisitDate(visit.date)}
              </span>
              <span className="font-manrope text-[11px] text-[#808080] block leading-4">
                {formatTimeRange(visit.time)}
              </span>
            </div>
          </div>

          {/* Agent row */}
          <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#f2f2f2]">
            <div className="flex items-center gap-2 min-w-0">
              <img src={agent.photo} alt={agent.name} className="size-8 rounded-full bg-[#f2f2f2] flex-shrink-0 object-cover" />
              <div className="min-w-0">
                <p className="font-manrope text-xs font-semibold text-[#1a1a1a] truncate">{agent.name}</p>
                <p className="font-manrope text-[10px] text-[#808080] truncate">{agent.creci}</p>
              </div>
            </div>
            <a
              href={`https://wa.me/${agent.whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{ backgroundColor: '#25d366' }}
              className="flex-shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-full text-white font-manrope text-xs font-semibold hover:opacity-90 transition-opacity"
            >
              <WhatsAppIcon />
              WhatsApp
            </a>
          </div>
        </>
      )}
    </div>
  )
}

/* ─── Pin with + icon ─── */
const PinPlusIcon = () => (
  <svg className="text-[#1a1a1a]" width="40" height="40" viewBox="0 0 40 40" fill="none">
    <path d="M20 4C13.37 4 8 9.37 8 16c0 9 12 20 12 20s12-11 12-20c0-6.63-5.37-12-12-12z" fill="currentColor" />
    <path d="M15 16h10M20 11v10" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
)

/* ─── Empty State ─── */
const EmptyState = ({ type }: { type: 'agendados' | 'concluidos' }) => (
  <div className="flex flex-col items-center justify-center py-24 gap-5">
    <h2 className="font-manrope text-xl font-bold text-[#1a1a1a] text-center">
      {type === 'agendados'
        ? 'Você ainda não tem visitas agendadas.'
        : 'Você ainda não tem visitas concluídas.'}
    </h2>
    <p className="font-manrope text-sm text-[#808080] text-center max-w-sm leading-5">
      Simplifique suas escolhas. Clique no ícone abaixo{'\n'}em imóveis que você gostou e quer agendar uma visita.
    </p>
    <PinPlusIcon />
    <Link
      href="/busca"
      className="px-8 py-3.5 rounded-full bg-[#298ee6] text-white font-manrope text-base font-semibold hover:bg-[#2180d0] transition-colors"
    >
      Procurar imóveis
    </Link>
  </div>
)

/* ═══════════════════════════════════════════
   MAIN COMPONENT
   ═══════════════════════════════════════════ */

export const VisitsPage = () => {
  const [activeTab, setActiveTab] = useState<TabKey>('Agendados')
  const { visitIds, visitPropertyCache, toggleVisit } = usePropertyActions()

  /* ─── Modal states ─── */
  const [cancelVisit, setCancelVisit] = useState<{ visit: IVisit; tourVisits?: IVisit[] } | null>(null)
  const [deleteVisit, setDeleteVisit] = useState<IVisit | null>(null)
  const [scheduleModal, setScheduleModal] = useState<{
    open: boolean
    visit?: IVisit
    tourData?: { name: string; date: string; time: string; propertyIds: string[] }
  }>({ open: false })
  const [summaryModal, setSummaryModal] = useState<{
    open: boolean
    tourName: string
    date: string
    time: string
    visits: IVisit[]
  }>({ open: false, tourName: '', date: '', time: '', visits: [] })

  /* ─── Local schedule overrides: propertyId → { date, time } ─── */
  const [scheduleOverrides, setScheduleOverrides] = useState<
    Map<string, { date: string; time: string }>
  >(new Map())

  /* ─── Tours state: user-created tours from the ScheduleTourModal ─── */
  const [userTours, setUserTours] = useState<ITour[]>([])

  /* ─── Sync tours when visitIds change (property removed externally) ─── */
  /* If a property is un-toggled from another page (home, search, discover),
     remove its visit from any tour. If tour drops to ≤1 visit, dissolve it
     (the remaining visit keeps its schedule via scheduleOverrides). */
  useEffect(() => {
    setUserTours((prev) => {
      let changed = false
      const updated = prev
        .map((tour) => {
          const validVisitIds = tour.visitIds.filter((vid) => {
            // Visit IDs follow the pattern "draft-{propId}"
            const propId = vid.replace('draft-', '')
            return visitIds.has(propId)
          })
          if (validVisitIds.length !== tour.visitIds.length) {
            changed = true
            return { ...tour, visitIds: validVisitIds }
          }
          return tour
        })
        .filter((t) => t.visitIds.length >= 2) // Tour needs at least 2 properties
      return changed ? updated : prev
    })
  }, [visitIds])

  /* ─── Build visits from visitIds (source of truth) ─── */
  /* Every selected property starts as a DRAFT (no date/time).
     Date/time only comes from scheduleOverrides after the user
     schedules via ScheduleTourModal. */
  const allVisits = useMemo(() => {
    const visits: IVisit[] = []

    for (const propId of visitIds) {
      // Snapshot cache first (real API properties don't exist in MOCK_PROPERTIES),
      // falling back to the mock array.
      const property = visitPropertyCache[propId] ?? MOCK_PROPERTIES.find((p) => p.id === propId)
      if (!property) continue

      const override = scheduleOverrides.get(propId)
      const agentIdx = visits.length % MOCK_AGENTS.length

      visits.push({
        id: `draft-${propId}`,
        property,
        agent: MOCK_AGENTS[agentIdx],
        date: override?.date || '',
        time: override?.time || '',
        status: 'agendada',
        createdAt: new Date().toISOString(),
      })
    }

    return visits
  }, [visitIds, visitPropertyCache, scheduleOverrides])

  /* ─── Split into tabs ─── */
  const scheduledVisits = useMemo(
    () => allVisits.filter((v) => v.status === 'agendada' || v.status === 'confirmada'),
    [allVisits]
  )
  const completedVisits = useMemo(
    () => allVisits.filter((v) => v.status === 'realizada'),
    [allVisits]
  )

  /* ─── Only user-created tours (tours are created by the user, never pre-loaded) ─── */
  const allTours = useMemo(() => [...userTours], [userTours])

  /* ─── Build tour cards + standalone visits for SCHEDULED tab ─── */
  const { tourCards, standaloneVisits } = useMemo(() => {
    const tourPropertyIds = new Set<string>()
    const tourCardsList: TourCardData[] = []

    for (const tour of allTours) {
      const tourVisits = tour.visitIds
        .map((vid) => scheduledVisits.find((v) => v.id === vid))
        .filter((v): v is IVisit => v != null)

      for (const visit of scheduledVisits) {
        if (visit.tourId === tour.id && !tourVisits.find((tv) => tv.id === visit.id)) {
          tourVisits.push(visit)
        }
      }

      if (tourVisits.length > 0) {
        tourCardsList.push({ tour, visits: tourVisits })
        for (const v of tourVisits) tourPropertyIds.add(v.property.id)
      }
    }

    const standalone = scheduledVisits.filter((v) => !tourPropertyIds.has(v.property.id))
    return { tourCards: tourCardsList, standaloneVisits: standalone }
  }, [scheduledVisits, allTours])

  /* ─── Build tour cards + standalone for COMPLETED tab ─── */
  const { completedTourCards, completedStandaloneVisits } = useMemo(() => {
    const tourPropertyIds = new Set<string>()
    const tourCardsList: TourCardData[] = []

    for (const tour of allTours) {
      const tourVisits = tour.visitIds
        .map((vid) => completedVisits.find((v) => v.id === vid))
        .filter((v): v is IVisit => v != null)

      for (const visit of completedVisits) {
        if (visit.tourId === tour.id && !tourVisits.find((tv) => tv.id === visit.id)) {
          tourVisits.push(visit)
        }
      }

      if (tourVisits.length > 0) {
        tourCardsList.push({ tour, visits: tourVisits })
        for (const v of tourVisits) tourPropertyIds.add(v.property.id)
      }
    }

    const standalone = completedVisits.filter((v) => !tourPropertyIds.has(v.property.id))
    return { completedTourCards: tourCardsList, completedStandaloneVisits: standalone }
  }, [completedVisits, allTours])

  /* ─── Handlers ─── */

  /** Delete: draft → simple modal, scheduled → cancel modal with reason */
  const handleDelete = useCallback((visit: IVisit, tourVisits?: IVisit[]) => {
    const isDraft = !visit.date && !visit.time
    if (isDraft) {
      setDeleteVisit(visit)
    } else {
      setCancelVisit({ visit, tourVisits })
    }
  }, [])

  const handleConfirmDelete = useCallback(() => {
    if (deleteVisit) {
      toggleVisit(deleteVisit.property.id)
    }
    setDeleteVisit(null)
  }, [deleteVisit, toggleVisit])

  const handleConfirmCancel = useCallback((_visitId: string, _reason: string) => {
    if (cancelVisit) {
      // If it's a tour cancellation, remove all tour properties
      if (cancelVisit.tourVisits && cancelVisit.tourVisits.length > 1) {
        for (const v of cancelVisit.tourVisits) {
          toggleVisit(v.property.id)
        }
        // Also remove the user tour
        setUserTours((prev) => {
          const tourVisitIds = new Set(cancelVisit.tourVisits!.map((v) => v.id))
          return prev
            .map((t) => ({ ...t, visitIds: t.visitIds.filter((vid) => !tourVisitIds.has(vid)) }))
            .filter((t) => t.visitIds.length > 0)
        })
      } else {
        toggleVisit(cancelVisit.visit.property.id)
      }
    }
    setCancelVisit(null)
  }, [cancelVisit, toggleVisit])

  const handleOpenReschedule = useCallback((visit: IVisit) => {
    setScheduleModal({ open: true, visit })
  }, [])

  const handleOpenRescheduleTour = useCallback((tour: ITour, visits: IVisit[]) => {
    setScheduleModal({
      open: true,
      visit: visits[0],
      tourData: {
        name: tour.name,
        date: tour.date,
        time: tour.time,
        propertyIds: visits.map((v) => v.property.id),
      },
    })
  }, [])

  /** Click on a scheduled (not expired) card → show summary */
  const handleClickTourCard = useCallback((tourData: TourCardData) => {
    setSummaryModal({
      open: true,
      tourName: tourData.tour.name,
      date: tourData.tour.date,
      time: tourData.tour.time,
      visits: tourData.visits,
    })
  }, [])

  const handleClickVisitCard = useCallback((visit: IVisit) => {
    setSummaryModal({
      open: true,
      tourName: visit.property.title,
      date: visit.date,
      time: visit.time,
      visits: [visit],
    })
  }, [])

  const handleSchedule = useCallback((data: {
    tourName: string
    date: string
    time: string
    propertyIds: string[]
  }) => {
    setScheduleOverrides((prev) => {
      const next = new Map(prev)
      for (const propId of data.propertyIds) {
        next.set(propId, { date: data.date, time: data.time })
      }
      return next
    })

    if (data.propertyIds.length > 1) {
      const tourId = `user-tour-${Date.now()}`
      const visitIdsForTour = data.propertyIds.map((propId) => {
        const visit = allVisits.find((v) => v.property.id === propId)
        return visit?.id || `draft-${propId}`
      })

      setUserTours((prev) => {
        const cleaned = prev
          .map((t) => ({
            ...t,
            visitIds: t.visitIds.filter((vid) => !visitIdsForTour.includes(vid)),
          }))
          .filter((t) => t.visitIds.length > 0)

        return [
          ...cleaned,
          {
            id: tourId,
            name: data.tourName || 'Meu roteiro',
            date: data.date,
            time: data.time,
            visitIds: visitIdsForTour,
          },
        ]
      })
    } else {
      const propId = data.propertyIds[0]
      if (propId) {
        const visit = allVisits.find((v) => v.property.id === propId)
        const visitId = visit?.id || `draft-${propId}`
        setUserTours((prev) =>
          prev
            .map((t) => ({ ...t, visitIds: t.visitIds.filter((vid) => vid !== visitId) }))
            .filter((t) => t.visitIds.length > 0)
        )
      }
    }

    setScheduleModal({ open: false })
  }, [allVisits])

  /* ─── Properties for the ScheduleTourModal ─── */
  /* Only draft (pending) properties + specific properties when rescheduling */
  const visitProperties = useMemo(() => {
    // Draft properties = visits without date/time (not yet scheduled)
    const draftProps = scheduledVisits
      .filter((v) => !v.date && !v.time)
      .map((v) => v.property)

    // When rescheduling a tour, also include those tour's properties
    if (scheduleModal.tourData) {
      const tourPropIds = new Set(scheduleModal.tourData.propertyIds)
      const tourProps = scheduledVisits
        .filter((v) => tourPropIds.has(v.property.id))
        .map((v) => v.property)
      const merged = [...tourProps]
      const ids = new Set(tourPropIds)
      for (const p of draftProps) {
        if (!ids.has(p.id)) {
          merged.push(p)
          ids.add(p.id)
        }
      }
      return merged
    }

    // When rescheduling a single visit, include it + other drafts
    if (scheduleModal.visit) {
      const id = scheduleModal.visit.property.id
      if (!draftProps.some((p) => p.id === id)) {
        return [scheduleModal.visit.property, ...draftProps]
      }
    }

    return draftProps
  }, [scheduledVisits, scheduleModal])

  const hasScheduledItems = tourCards.length > 0 || standaloneVisits.length > 0
  const hasCompletedItems = completedTourCards.length > 0 || completedStandaloneVisits.length > 0

  return (
    <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-8 pb-28">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 mb-6">
        <Link
          href="/"
          className="font-manrope text-sm text-[#808080] hover:text-[#298ee6] transition-colors"
        >
          Início
        </Link>
        <span className="font-manrope text-sm text-[#808080]">&gt;</span>
        <span className="font-manrope text-sm text-[#1a1a1a] font-medium">
          Minhas visitas
        </span>
      </nav>

      {/* Title + Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-8">
        <h1 className="font-manrope text-2xl font-bold text-[#1a1a1a]">
          Minhas visitas
        </h1>
        <ToggleTabs
          tabs={TABS}
          activeTab={activeTab}
          onChange={(tab) => setActiveTab(tab as TabKey)}
        />
      </div>

      {/* Content */}
      {activeTab === 'Agendados' ? (
        !hasScheduledItems ? (
          <EmptyState type="agendados" />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-[23px] gap-y-8">
            {tourCards.map((tc) => (
              <TourCard
                key={tc.tour.id}
                tourData={tc}
                onDelete={handleDelete}
                onRescheduleTour={handleOpenRescheduleTour}
                onClickCard={handleClickTourCard}
              />
            ))}
            {standaloneVisits.map((visit) => (
              <VisitCard
                key={visit.id}
                visit={visit}
                isDraft={!visit.date && !visit.time}
                onDelete={handleDelete}
                onReschedule={handleOpenReschedule}
                onClickCard={handleClickVisitCard}
              />
            ))}
          </div>
        )
      ) : (
        !hasCompletedItems ? (
          <EmptyState type="concluidos" />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-[23px] gap-y-8">
            {completedTourCards.map((tc) => (
              <TourCard
                key={tc.tour.id}
                tourData={tc}
                isCompleted
                onRescheduleTour={handleOpenRescheduleTour}
              />
            ))}
            {completedStandaloneVisits.map((visit) => (
              <VisitCard
                key={visit.id}
                visit={visit}
                isCompleted
                onReschedule={handleOpenReschedule}
              />
            ))}
          </div>
        )
      )}

      {/* Cancel Visit Modal (scheduled visits with agent) */}
      <CancelVisitModal
        isOpen={cancelVisit !== null}
        visit={cancelVisit?.visit ?? null}
        tourVisits={cancelVisit?.tourVisits}
        onClose={() => setCancelVisit(null)}
        onConfirm={handleConfirmCancel}
      />

      {/* Delete Visit Modal (draft/unscheduled visits) */}
      <DeleteVisitModal
        isOpen={deleteVisit !== null}
        onClose={() => setDeleteVisit(null)}
        onConfirm={handleConfirmDelete}
      />

      {/* Tour Summary Modal */}
      <TourSummaryModal
        isOpen={summaryModal.open}
        onClose={() => setSummaryModal({ open: false, tourName: '', date: '', time: '', visits: [] })}
        tourName={summaryModal.tourName}
        date={summaryModal.date}
        time={summaryModal.time}
        visits={summaryModal.visits}
      />

      {/* Schedule Tour Modal */}
      <ScheduleTourModal
        isOpen={scheduleModal.open}
        onClose={() => setScheduleModal({ open: false })}
        initialVisit={scheduleModal.visit}
        initialTour={scheduleModal.tourData}
        visitProperties={visitProperties}
        onSchedule={handleSchedule}
      />

      {/* Lya floating bar */}
      <LyaFloatingBar />
    </div>
  )
}
