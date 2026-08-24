'use client'

import { useState, useEffect, useCallback } from 'react'
import { useCurrentUser } from '@/presentation/hooks/useCurrentUser'

/* ── Envelope / mail sent icon ── */
const MailSentIcon = () => (
  <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
    <rect x="4" y="10" width="40" height="28" rx="4" stroke="#298ee6" strokeWidth="2" />
    <path d="M4 14l20 12 20-12" stroke="#298ee6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="38" cy="16" r="6" fill="#298ee6" />
    <path d="M35.5 16l1.8 1.8 3.2-3.2" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

interface AgentContactCardProps {
  onClose?: () => void
  hideEmail?: boolean
  /** Nome do empreendimento/imóvel — vira a Campanha no Sigavi. */
  product?: string
  /** Empreendimento do ABC → roteia pra roleta "Apartamentos ABC" no Sigavi. */
  isAbc?: boolean
}

export const AgentContactCard = ({ onClose, hideEmail, product, isAbc }: AgentContactCardProps = {}) => {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [showConfirmation, setShowConfirmation] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  // Autocomplete com dados do usuário logado
  const { user, isLoggedIn } = useCurrentUser()

  useEffect(() => {
    if (isLoggedIn && user) {
      if (!name && user.name) setName(user.name)
      if (!email && user.email) setEmail(user.email)
      if (!phone && user.phone) setPhone(user.phone)
    }
  }, [isLoggedIn, user])

  const handleSubmit = useCallback(async () => {
    if (!name.trim() || (!hideEmail && !email.trim()) || !phone.trim()) return
    setError('')
    setSubmitting(true)
    try {
      // Envia pro Sigavi via BFF (/api/contact → SDR /site/lead). NÃO abre WhatsApp:
      // o corretor recebe o lead e retorna o contato.
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          email: hideEmail ? undefined : email.trim(),
          product: product || undefined,
          isAbc: isAbc === true,
        }),
      })
      if (!res.ok) throw new Error('request_failed')
      setShowConfirmation(true)
    } catch {
      setError('Não foi possível enviar agora. Tente novamente em instantes.')
    } finally {
      setSubmitting(false)
    }
  }, [name, email, phone, hideEmail, product, isAbc])

  const handleCloseConfirmation = useCallback(() => {
    setShowConfirmation(false)
    // Reset form
    setName('')
    setEmail('')
    setPhone('')
  }, [])

  return (
    <div className={`flex flex-col gap-5 relative overflow-hidden${onClose ? '' : ' bg-white border border-[#d8d8d8] rounded-2xl p-6'}`}>
      {/* ═══ Success Confirmation Overlay ═══ */}
      {showConfirmation && (
        <div className="absolute inset-0 z-10 bg-white rounded-2xl flex flex-col items-center justify-center p-8 text-center animate-in fade-in duration-300">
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
            <MailSentIcon />
          </div>

          {/* Title */}
          <h3 className="font-manrope text-lg font-bold text-[#1a1a1a] mb-2">
            Informações enviadas!
          </h3>

          {/* Description */}
          <p className="font-manrope text-sm text-[#595959] leading-relaxed max-w-[280px] mb-6">
            Recebemos seus dados. <strong className="text-[#1a1a1a]">Um corretor entrará em contato</strong> com você em breve.
          </p>

          {/* CTA */}
          <button
            type="button"
            onClick={handleCloseConfirmation}
            className="w-full border border-[#d8d8d8] text-[#1a1a1a] font-manrope font-bold text-sm py-3 rounded-full hover:bg-[#f2f2f2] transition-colors"
          >
            Entendi
          </button>
        </div>
      )}

      {/* Title */}
      <div className="flex items-center justify-between">
        <h3 className="font-manrope text-lg font-bold text-[#1a1a1a]">
          Entre em contato
        </h3>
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

      {/* Name input */}
      <input
        type="text"
        placeholder="Nome*"
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="border border-[#d8d8d8] rounded-xl h-12 px-4 text-sm font-manrope text-[#1a1a1a] placeholder:text-[#808080] focus:outline-none focus:border-[#298ee6] transition-colors"
      />

      {/* Email input */}
      {!hideEmail && (
        <input
          type="email"
          placeholder="E-mail*"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="border border-[#d8d8d8] rounded-xl h-12 px-4 text-sm font-manrope text-[#1a1a1a] placeholder:text-[#808080] focus:outline-none focus:border-[#298ee6] transition-colors"
        />
      )}

      {/* Phone input with Brazil flag */}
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

      {/* Erro de envio */}
      {error && (
        <p className="font-manrope text-xs text-[#d92d20] leading-relaxed -mt-2">{error}</p>
      )}

      {/* CTA — envia o lead pro corretor (Sigavi) */}
      <button
        type="button"
        onClick={handleSubmit}
        disabled={submitting || !name.trim() || (!hideEmail && !email.trim()) || !phone.trim()}
        className="w-full flex items-center justify-center gap-2 bg-[#298ee6] text-white font-manrope font-bold text-base py-3.5 rounded-full hover:bg-[#2180d0] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {submitting ? 'Enviando…' : 'Solicitar contato'}
      </button>

      {/* Legal text */}
      <p className="font-manrope text-xs text-[#808080] leading-relaxed">
        Ao continuar concordo com os{' '}
        <a href="#" className="text-[#298ee6] hover:underline">termos de uso</a>
        {' '}e{' '}
        <a href="#" className="text-[#298ee6] hover:underline">política de privacidade</a>
        , para ser contatado sobre este empreendimento e afirmo ter mais de 18 anos.
      </p>
    </div>
  )
}
