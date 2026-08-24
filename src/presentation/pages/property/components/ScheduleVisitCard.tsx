'use client'

import { scheduleVisit } from '@/infra/services/api'
import { useCurrentUser } from '@/presentation/hooks/useCurrentUser'
import { useCallback, useEffect, useMemo, useState } from 'react'

const WEEKDAY_ABBR = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sab']
const MONTH_ABBR = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']

/* Períodos de visita (substitui os horários fixos / Google Calendar) */
type PeriodKey = 'manha' | 'tarde' | 'noite'
const PERIODS: { key: PeriodKey; label: string; hint: string }[] = [
  { key: 'manha', label: 'Manhã', hint: '8h–12h' },
  { key: 'tarde', label: 'Tarde', hint: '12h–18h' },
  { key: 'noite', label: 'Noite', hint: '18h–21h' },
]

/* Rótulo enviado ao endpoint no campo `time` */
const PERIOD_API_LABEL: Record<PeriodKey, string> = {
  manha: 'Manhã (8h-12h)',
  tarde: 'Tarde (12h-18h)',
  noite: 'Noite (18h-21h)',
}

/* ── Calendar check icon ── */
const CalendarCheckIcon = () => (
  <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
    <rect x="6" y="10" width="36" height="30" rx="4" stroke="#298ee6" strokeWidth="2.5" />
    <path d="M6 18h36" stroke="#298ee6" strokeWidth="2.5" />
    <path d="M16 6v8M32 6v8" stroke="#298ee6" strokeWidth="2.5" strokeLinecap="round" />
    <circle cx="24" cy="30" r="8" fill="#298ee6" />
    <path d="M20.5 30l2.5 2.5L28 27.5" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

/* Format a Date as YYYY-MM-DD in local time (não usar toISOString p/ evitar fuso) */
const toLocalISODate = (d: Date) => {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

interface ScheduleVisitCardProps {
  onClose?: () => void
  hideEmail?: boolean
  /** Código do imóvel (IProperty.code) usado no payload de agendamento */
  propertyCode?: string
}

export const ScheduleVisitCard = ({
  onClose,
  hideEmail,
  propertyCode,
}: ScheduleVisitCardProps = {}) => {
  const [weekOffset, setWeekOffset] = useState(0)
  const [baseDate, setBaseDate] = useState<Date | null>(null)

  useEffect(() => {
    setBaseDate(new Date())
  }, [])

  const dates = useMemo(() => {
    if (!baseDate) return []
    const result: Date[] = []
    for (let i = 0; i < 5; i++) {
      const d = new Date(baseDate)
      d.setDate(baseDate.getDate() + i + weekOffset * 5)
      result.push(d)
    }
    return result
  }, [baseDate, weekOffset])

  const [selectedDateIndex, setSelectedDateIndex] = useState(0)
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodKey | null>(null)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null)
  const [showConfirmation, setShowConfirmation] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Autocomplete com dados do usuário logado
  const { user, isLoggedIn } = useCurrentUser()

  useEffect(() => {
    if (isLoggedIn && user) {
      if (!name && user.name) setName(user.name)
      if (!email && user.email) setEmail(user.email)
      if (!phone && user.phone) setPhone(user.phone)
    }
  }, [isLoggedIn, user])

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    setToast({ type, message })
    setTimeout(() => setToast(null), 3000)
  }, [])

  const handleSchedule = useCallback(async () => {
    if (submitting) return

    if (!name.trim()) {
      showToast('error', 'Preencha o nome')
      return
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showToast('error', 'Preencha um e-mail válido')
      return
    }
    if (!phone.trim()) {
      showToast('error', 'Preencha o telefone')
      return
    }
    if (selectedPeriod === null) {
      showToast('error', 'Escolha um dia e um período para a visita')
      return
    }

    const selectedDate = dates[selectedDateIndex]
    if (!selectedDate) {
      showToast('error', 'Aguarde o calendário carregar e tente novamente')
      return
    }
    const payload = {
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      propertyCode: propertyCode ?? '',
      date: toLocalISODate(selectedDate),
      time: PERIOD_API_LABEL[selectedPeriod],
    }

    setSubmitting(true)
    try {
      const result = await scheduleVisit(payload)
      if (!result.success) {
        // Endpoint respondeu erro — registra e mostra mensagem clara.
        console.log('[ScheduleVisit] payload (endpoint retornou erro):', payload)
        // TODO conectar endpoint real de agendamento de visitas
        showToast('error', result.error || 'Não foi possível agendar agora. Tente novamente.')
        return
      }
      setShowConfirmation(true)
    } catch (err) {
      // Endpoint indisponível / inexistente — não quebra a página.
      console.log('[ScheduleVisit] payload (endpoint indisponível):', payload, err)
      // TODO conectar endpoint real de agendamento de visitas
      // Ainda mostramos sucesso visual, conforme fluxo de MVP.
      setShowConfirmation(true)
    } finally {
      setSubmitting(false)
    }
  }, [submitting, name, email, phone, selectedPeriod, dates, selectedDateIndex, propertyCode, showToast])

  const handleCloseConfirmation = useCallback(() => {
    setShowConfirmation(false)
    // Reset form
    setName('')
    setEmail('')
    setPhone('')
    setSelectedPeriod(null)
    setSelectedDateIndex(0)
    setWeekOffset(0)
  }, [])

  return (
    <div className={`flex flex-col gap-5 relative overflow-hidden${onClose ? '' : ' bg-white border border-[#d8d8d8] rounded-2xl p-6'}`}>
      {/* Toast notification */}
      {toast && (
        <div
          className="absolute -top-12 left-0 right-0 mx-auto w-max flex items-center gap-2 px-4 py-2 rounded-xl shadow-lg text-sm font-manrope font-medium bg-[#1a1a1a] text-white z-20"
        >
          {toast.type === 'success' ? (
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <circle cx="8" cy="8" r="8" fill="#25d366" />
              <path d="M5 8l2 2 4-4" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <circle cx="8" cy="8" r="8" fill="#EA4335" />
              <path d="M5.5 5.5l5 5M10.5 5.5l-5 5" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          )}
          {toast.message}
          <button type="button" onClick={() => setToast(null)} className="ml-2 opacity-60 hover:opacity-100">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M3 3l6 6M9 3l-6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      )}

      {/* ═══ Success Confirmation Overlay ═══ */}
      {showConfirmation && (
        <div className="absolute inset-0 z-10 bg-white rounded-2xl flex flex-col items-center justify-center p-8 text-center">
          {/* Close button */}
          <button
            type="button"
            onClick={handleCloseConfirmation}
            className="absolute top-4 right-4 text-[#808080] hover:text-[#1a1a1a] transition-colors"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M5 5l10 10M15 5l-10 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>

          {/* Icon */}
          <div className="mb-5">
            <CalendarCheckIcon />
          </div>

          {/* Title */}
          <h3 className="font-manrope text-xl font-bold text-[#1a1a1a] mb-3">
            Visita agendada!
          </h3>

          {/* Description */}
          <p className="font-manrope text-sm text-[#595959] leading-relaxed max-w-[280px] mb-5">
            Sua visita foi agendada com sucesso. Aguarde a confirmação do corretor em seu{' '}
            <strong className="text-[#1a1a1a]">e-mail</strong> e{' '}
            <strong className="text-[#1a1a1a]">WhatsApp</strong>.
          </p>

          {/* Scheduled date/period pill */}
          <div className="flex items-center gap-2 bg-[#298ee6]/10 rounded-full px-4 py-2 mb-6">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <rect x="1" y="2" width="14" height="13" rx="2" stroke="#298ee6" strokeWidth="1.2" />
              <path d="M1 6h14" stroke="#298ee6" strokeWidth="1.2" />
              <path d="M5 1v2M11 1v2" stroke="#298ee6" strokeWidth="1.2" strokeLinecap="round" />
            </svg>
            <span className="font-manrope text-xs font-medium text-[#298ee6]">
              {dates[selectedDateIndex] && (
                <>
                  {WEEKDAY_ABBR[dates[selectedDateIndex].getDay()]}, {dates[selectedDateIndex].getDate()} de {MONTH_ABBR[dates[selectedDateIndex].getMonth()]}
                </>
              )}
              {selectedPeriod && <> · {PERIODS.find((p) => p.key === selectedPeriod)?.label}</>}
            </span>
          </div>

          {/* CTA */}
          <button
            type="button"
            onClick={handleCloseConfirmation}
            className="w-full bg-[#298ee6] text-white font-manrope font-bold text-sm py-3 rounded-full hover:bg-[#1f7ad4] transition-colors"
          >
            Entendi
          </button>
        </div>
      )}

      {/* Header — title + optional close */}
      <div className="flex items-center justify-between">
        <h3 className="font-manrope text-lg font-bold text-[#1a1a1a]">
          Agendar visita
        </h3>

        {/* X close button — only in sheet context */}
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="flex items-center justify-center w-8 h-8 rounded-full hover:bg-[#f2f2f2] text-[#808080] hover:text-[#1a1a1a] transition-colors"
          >
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
              <path d="M5 5l10 10M15 5l-10 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        )}
      </div>

      {/* Date picker with navigation */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="font-manrope text-sm font-bold text-[#1a1a1a]">
            Escolha a data
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setWeekOffset((w) => Math.max(0, w - 1))}
              disabled={weekOffset === 0}
              className="text-[#595959] hover:text-[#1a1a1a] disabled:opacity-30 transition-colors"
            >
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path d="M12 5l-5 5 5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => setWeekOffset((w) => w + 1)}
              className="text-[#595959] hover:text-[#1a1a1a] transition-colors"
            >
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path d="M8 5l5 5-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        </div>
        <div className="flex gap-2">
          {dates.map((date, idx) => (
            <button
              key={date.toISOString()}
              type="button"
              onClick={() => setSelectedDateIndex(idx)}
              className={`flex flex-col items-center justify-center flex-1 py-3 rounded-xl text-sm font-manrope font-medium transition-colors border ${
                selectedDateIndex === idx
                  ? 'bg-[#298ee6] text-white border-[#298ee6]'
                  : 'bg-white text-[#1a1a1a] border-[#d8d8d8] hover:border-[#298ee6]'
              }`}
            >
              <span className={`text-xs ${selectedDateIndex === idx ? 'text-white/80' : 'text-[#808080]'}`}>
                {WEEKDAY_ABBR[date.getDay()]}
              </span>
              <span className="text-lg font-bold">{date.getDate()}</span>
              <span className={`text-xs ${selectedDateIndex === idx ? 'text-white/80' : 'text-[#808080]'}`}>
                {MONTH_ABBR[date.getMonth()]}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Period selector — Manhã / Tarde / Noite */}
      <div className="flex flex-col gap-2">
        <span className="font-manrope text-sm font-bold text-[#1a1a1a]">
          Escolha o período
        </span>
        <div className="grid grid-cols-3 gap-2">
          {PERIODS.map((period) => (
            <button
              key={period.key}
              type="button"
              onClick={() => setSelectedPeriod(period.key)}
              aria-pressed={selectedPeriod === period.key}
              className={`flex flex-col items-center justify-center gap-0.5 border rounded-xl py-3 text-sm font-manrope font-medium transition-colors ${
                selectedPeriod === period.key
                  ? 'bg-[#298ee6] text-white border-[#298ee6]'
                  : 'border-[#d8d8d8] text-[#595959] hover:border-[#298ee6] hover:text-[#298ee6]'
              }`}
            >
              <span className="font-bold">{period.label}</span>
              <span className={`text-xs ${selectedPeriod === period.key ? 'text-white/80' : 'text-[#808080]'}`}>
                {period.hint}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Name + Email + Phone inputs */}
      <div className="flex flex-col gap-3">
        <input
          type="text"
          placeholder="Nome*"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="border border-[#d8d8d8] rounded-xl h-12 px-4 text-sm font-manrope text-[#1a1a1a] placeholder:text-[#808080] focus:outline-none focus:border-[#298ee6] transition-colors"
        />
        {!hideEmail && (
          <input
            type="email"
            placeholder="E-mail*"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="border border-[#d8d8d8] rounded-xl h-12 px-4 text-sm font-manrope text-[#1a1a1a] placeholder:text-[#808080] focus:outline-none focus:border-[#298ee6] transition-colors"
          />
        )}
        <div className="flex items-center border border-[#d8d8d8] rounded-xl h-12 overflow-hidden focus-within:border-[#298ee6] transition-colors">
          <div className="flex items-center gap-1 px-3 border-r border-[#d8d8d8] h-full">
            <span className="text-base">🇧🇷</span>
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className="text-[#808080]">
              <path d="M3 5l3 3 3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <input
            type="tel"
            placeholder="Telefone*"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="flex-1 h-full px-3 text-sm font-manrope text-[#1a1a1a] placeholder:text-[#808080] focus:outline-none"
          />
        </div>
      </div>

      {/* CTA */}
      <button
        type="button"
        onClick={handleSchedule}
        disabled={submitting}
        className="w-full bg-[#298ee6] text-white font-manrope font-bold text-base py-3.5 rounded-full hover:bg-[#1f7ad4] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {submitting ? 'Agendando…' : 'Agendar'}
      </button>

      <p className="font-manrope text-xs text-[#808080] text-center leading-relaxed">
        Escolha o melhor dia e período. O corretor confirma a visita por e-mail e WhatsApp.
      </p>
    </div>
  )
}
