'use client'

import { defaultAssistantIdentity } from '@/presentation/config/assistant'
import { Dismiss24Regular } from '@fluentui/react-icons'
import { useEffect, useRef, useState } from 'react'

interface LoginModalProps {
  isOpen: boolean
  onClose: () => void
  onLogin: (data: { name?: string; phone?: string; email?: string }) => void
  /** Which step to show when opening. Defaults to "phone". */
  initialStep?: Step
}

type Step = 'phone' | 'code' | 'register'

const LyaModalAvatar = ({ size = 56 }: { size?: number }) => {
  const { name, avatarSrc } = defaultAssistantIdentity()
  return (
    <img
      src={avatarSrc}
      alt={name}
      className="rounded-full object-cover flex-shrink-0"
      style={{ width: size, height: size }}
      draggable={false}
    />
  )
}

export const LoginModal = ({
  isOpen,
  onClose,
  onLogin,
  initialStep = 'phone',
}: LoginModalProps) => {
  const overlayRef = useRef<HTMLDivElement>(null)
  const [step, setStep] = useState<Step>(initialStep)
  const [phone, setPhone] = useState('')
  const [code, setCode] = useState(['', '', '', '', ''])
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [countdown, setCountdown] = useState(82)
  const [sending, setSending] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const codeRefs = useRef<(HTMLInputElement | null)[]>([])

  // Sync step when initialStep changes (e.g. opening with "register")
  useEffect(() => {
    if (isOpen) {
      setStep(initialStep)
    }
  }, [isOpen, initialStep])

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
      setStep(initialStep)
      setPhone('')
      setCode(['', '', '', '', ''])
      setName('')
      setEmail('')
      setTermsAccepted(false)
      setCountdown(82)
      setError(null)
      setSending(false)
      setVerifying(false)
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [isOpen])

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    if (isOpen) {
      window.addEventListener('keydown', handleEscape)
    }
    return () => window.removeEventListener('keydown', handleEscape)
  }, [isOpen, onClose])

  useEffect(() => {
    if (step === 'code' && countdown > 0) {
      const timer = setInterval(() => setCountdown((c) => c - 1), 1000)
      return () => clearInterval(timer)
    }
  }, [step, countdown])

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === overlayRef.current) onClose()
  }

  // Envia o código OTP pelo backend (WhatsApp via WHAPI). Em dev sem WHAPI, o
  // endpoint devolve devCode — preenchemos os campos p/ facilitar o teste.
  const requestCode = async () => {
    setError(null)
    setSending(true)
    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data?.error || 'Não foi possível enviar o código.')
        return false
      }
      if (data?.devCode) {
        setCode(String(data.devCode).slice(0, 5).split(''))
      }
      return true
    } catch {
      setError('Falha de conexão. Tente novamente.')
      return false
    } finally {
      setSending(false)
    }
  }

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!phone.trim() || sending) return
    const ok = await requestCode()
    if (ok) {
      setStep('code')
      setCountdown(82)
    }
  }

  const handleResend = async () => {
    if (countdown > 0 || sending) return
    const ok = await requestCode()
    if (ok) setCountdown(82)
  }

  const handleCodeChange = (index: number, value: string) => {
    if (value.length > 1) value = value.slice(-1)
    if (!/^\d*$/.test(value)) return
    const newCode = [...code]
    newCode[index] = value
    setCode(newCode)
    if (value && index < 4) {
      codeRefs.current[index + 1]?.focus()
    }
  }

  const handleCodeKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      codeRefs.current[index - 1]?.focus()
    }
  }

  const handleCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!code.every((d) => d !== '') || verifying) return
    setError(null)
    setVerifying(true)
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, code: code.join('') }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data?.error || 'Código inválido ou expirado.')
        return
      }
      onLogin({ phone })
      onClose()
    } catch {
      setError('Falha de conexão. Tente novamente.')
    } finally {
      setVerifying(false)
    }
  }

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (name.trim() && phone.trim() && email.trim() && termsAccepted) {
      onLogin({ name, phone, email })
      onClose()
    }
  }

  const formatCountdown = (s: number) => {
    const min = Math.floor(s / 60)
    const sec = s % 60
    return `${min}:${sec.toString().padStart(2, '0')}`
  }

  const maskedPhone = phone
    ? `+55 ${phone.slice(0, 2)} ***** ${phone.slice(-4)}`
    : ''

  if (!isOpen) return null

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[60] flex items-center justify-center"
      onClick={handleOverlayClick}
    >
      <div className="bg-white rounded-3xl p-8 max-w-[440px] w-full mx-4 relative">
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 w-9 h-9 flex items-center justify-center rounded-full bg-[#f2f2f2] hover:bg-[#e5e5e5] transition-colors text-[#595959]"
          aria-label="Fechar"
        >
          <Dismiss24Regular className="w-5 h-5" />
        </button>

        {/* Step: Phone */}
        {step === 'phone' && (
          <form
            onSubmit={handlePhoneSubmit}
            className="flex flex-col items-center"
          >
            {/* Lya avatar + speech bubble */}
            <div className="flex items-start gap-3 mb-8 w-full">
              <LyaModalAvatar size={56} />
              <div className="bg-[#f2f2f2] rounded-2xl rounded-tl-md px-4 py-3 flex-1">
                <p className="text-sm text-[#595959] font-manrope text-center">
                  Olá! Informe seu número cadastrado para receber o código de
                  acesso.
                </p>
              </div>
            </div>

            {/* Phone input */}
            <div className="w-full border border-[#d8d8d8] rounded-2xl flex items-center overflow-hidden mb-6">
              <div className="flex items-center gap-2 px-4 py-3 border-r border-[#d8d8d8]">
                <span className="text-lg">🇧🇷</span>
                <svg className="text-[#595959]" width="12" height="12" viewBox="0 0 12 12" fill="none">
                  <path
                    d="M3 5L6 8L9 5"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <div className="flex-1 px-4 py-3">
                <label className="block text-[11px] text-[#808080] font-manrope">
                  Número de contato*
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                  placeholder="+55 (11) 99999-9999"
                  className="w-full bg-transparent text-base text-[#1a1a1a] font-manrope outline-none"
                />
              </div>
            </div>

            {error && (
              <p className="w-full -mt-3 mb-3 text-sm text-red-500 font-manrope text-center">
                {error}
              </p>
            )}

            {/* Enter button */}
            <button
              type="submit"
              disabled={!phone.trim() || sending}
              className="w-full h-14 bg-[#298ee6] hover:bg-[#2180d0] disabled:opacity-50 text-white font-semibold font-manrope text-base rounded-2xl transition-colors"
            >
              {sending ? 'Enviando…' : 'Entrar'}
            </button>

            {/* Create account link */}
            <p className="text-sm text-[#808080] font-manrope mt-5">
              Não tem conta?{' '}
              <button
                type="button"
                onClick={() => setStep('register')}
                className="text-[#298ee6] font-semibold hover:underline"
              >
                Criar conta
              </button>
            </p>
          </form>
        )}

        {/* Step: Code verification */}
        {step === 'code' && (
          <form
            onSubmit={handleCodeSubmit}
            className="flex flex-col items-center"
          >
            {/* Lya avatar + speech bubble */}
            <div className="flex items-start gap-3 mb-8 w-full">
              <LyaModalAvatar size={56} />
              <div className="bg-[#f2f2f2] rounded-2xl rounded-tl-md px-4 py-3 flex-1">
                <p className="text-sm text-[#595959] font-manrope text-center">
                  Informe o código que acabamos de enviar para o número{' '}
                  {maskedPhone}.
                </p>
              </div>
            </div>

            {/* Code inputs */}
            <div className="flex gap-3 mb-6">
              {code.map((digit, i) => (
                <input
                  key={i}
                  ref={(el) => {
                    codeRefs.current[i] = el
                  }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleCodeChange(i, e.target.value)}
                  onKeyDown={(e) => handleCodeKeyDown(i, e)}
                  className="w-16 h-20 text-center text-3xl font-bold font-manrope text-[#1a1a1a] border border-[#d8d8d8] rounded-2xl outline-none focus:border-[#298ee6] transition-colors"
                />
              ))}
            </div>

            {/* Resend */}
            <div className="flex items-center gap-2 mb-6">
              <span className="text-sm text-[#808080] font-manrope">
                Não recebeu o código?
              </span>
              <button
                type="button"
                onClick={handleResend}
                disabled={countdown > 0 || sending}
                className="text-sm text-[#1a1a1a] font-semibold font-manrope disabled:opacity-50"
              >
                Reenviar
              </button>
              {countdown > 0 && (
                <span className="text-sm text-[#808080] font-manrope">
                  em {formatCountdown(countdown)} min
                </span>
              )}
            </div>

            {error && (
              <p className="w-full -mt-2 mb-4 text-sm text-red-500 font-manrope text-center">
                {error}
              </p>
            )}

            {/* Enter button */}
            <button
              type="submit"
              disabled={!code.every((d) => d !== '') || verifying}
              className="w-full h-14 bg-[#298ee6] hover:bg-[#2180d0] disabled:opacity-50 text-white font-semibold font-manrope text-base rounded-2xl transition-colors"
            >
              {verifying ? 'Verificando…' : 'Entrar'}
            </button>
          </form>
        )}

        {/* Step: Register */}
        {step === 'register' && (
          <form
            onSubmit={handleRegisterSubmit}
            className="flex flex-col items-center"
          >
            {/* Lya avatar + speech bubble */}
            <div className="flex items-start gap-3 mb-6 w-full">
              <LyaModalAvatar size={56} />
              <div className="bg-[#f2f2f2] rounded-2xl rounded-tl-md px-4 py-3 flex-1">
                <p className="text-sm text-[#595959] font-manrope text-center">
                  Crie sua conta para ter acesso a recomendações personalizadas
                </p>
              </div>
            </div>

            {/* Name */}
            <div className="w-full border border-[#d8d8d8] rounded-2xl px-4 py-3 mb-3">
              <label className="block text-[11px] text-[#808080] font-manrope">
                Nome completo*
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Seu nome"
                className="w-full bg-transparent text-base text-[#1a1a1a] font-manrope outline-none"
              />
            </div>

            {/* Phone */}
            <div className="w-full border border-[#d8d8d8] rounded-2xl flex items-center overflow-hidden mb-3">
              <div className="flex items-center gap-2 px-4 py-3 border-r border-[#d8d8d8]">
                <span className="text-lg">🇧🇷</span>
                <svg className="text-[#595959]" width="12" height="12" viewBox="0 0 12 12" fill="none">
                  <path
                    d="M3 5L6 8L9 5"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <div className="flex-1 px-4 py-3">
                <label className="block text-[11px] text-[#808080] font-manrope">
                  Número de contato*
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                  placeholder="+55 (11) 99999-9999"
                  className="w-full bg-transparent text-base text-[#1a1a1a] font-manrope outline-none"
                />
              </div>
            </div>

            {/* Email */}
            <div className="w-full border border-[#d8d8d8] rounded-2xl px-4 py-3 mb-4">
              <label className="block text-[11px] text-[#808080] font-manrope">
                E-mail
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                className="w-full bg-transparent text-base text-[#1a1a1a] font-manrope outline-none"
              />
            </div>

            {/* Terms checkbox */}
            <label className="flex items-start gap-3 w-full mb-6 cursor-pointer">
              <div
                className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center flex-shrink-0 mt-0.5 transition-colors ${
                  termsAccepted
                    ? 'bg-[#298ee6] border-[#298ee6]'
                    : 'border-[#d8d8d8]'
                }`}
                onClick={() => setTermsAccepted(!termsAccepted)}
              >
                {termsAccepted && (
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                    <path
                      d="M3.5 7L6 9.5L10.5 4.5"
                      stroke="white"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </div>
              <span className="text-sm text-[#595959] font-manrope leading-tight">
                Confirmo que li e concordo com os{' '}
                <a
                  href="/termos"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#298ee6] font-semibold hover:underline"
                >
                  Termos
                </a>{' '}
                e{' '}
                <a
                  href="/privacidade"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#298ee6] font-semibold hover:underline"
                >
                  Política de Privacidade
                </a>
                .
              </span>
            </label>

            {/* Create account button */}
            <button
              type="submit"
              disabled={
                !name.trim() || !phone.trim() || !email.trim() || !termsAccepted
              }
              className="w-full h-14 bg-[#298ee6] hover:bg-[#2180d0] disabled:opacity-50 text-white font-semibold font-manrope text-base rounded-2xl transition-colors"
            >
              Criar conta
            </button>

            {/* Already have account */}
            <p className="text-sm text-[#808080] font-manrope mt-5">
              Já tem conta?{' '}
              <button
                type="button"
                onClick={() => setStep('phone')}
                className="text-[#298ee6] font-semibold hover:underline"
              >
                Entre aqui!
              </button>
            </p>
          </form>
        )}
      </div>
    </div>
  )
}
