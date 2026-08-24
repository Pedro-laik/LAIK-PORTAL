'use client'

import { useState, useRef, useEffect } from 'react'
import { Dismiss24Regular } from '@fluentui/react-icons'
import { useProfile, type UserData } from '@/presentation/contexts/ProfileContext'

interface MyDataModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
  onError: () => void
}

/* ── Validation helpers ── */
const validateName = (v: string) => v.trim().length >= 2
const validatePhone = (v: string) => /^\+?\d[\d\s()-]{8,}$/.test(v.replace(/\s/g, ''))
const validateCPF = (v: string) => {
  if (!v.trim()) return true // optional
  const digits = v.replace(/\D/g, '')
  return digits.length === 11
}
const validateEmail = (v: string) => {
  if (!v.trim()) return true // optional
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
}

export function MyDataModal({ isOpen, onClose, onSuccess, onError }: MyDataModalProps) {
  const overlayRef = useRef<HTMLDivElement>(null)
  const { userData, setUserData } = useProfile()

  const [form, setForm] = useState<UserData>({ ...userData })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [touched, setTouched] = useState<Record<string, boolean>>({})

  // Sync form when opening
  useEffect(() => {
    if (isOpen) {
      setForm({ ...userData })
      setErrors({})
      setTouched({})
    }
  }, [isOpen, userData])

  // Body scroll lock
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => { document.body.style.overflow = '' }
  }, [isOpen])

  // Escape key
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    if (isOpen) window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [isOpen, onClose])

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === overlayRef.current) onClose()
  }

  const validateAll = (): boolean => {
    const newErrors: Record<string, string> = {}
    if (!validateName(form.name)) newErrors.name = 'Nome nao pode ser vazio'
    if (!validatePhone(form.phone)) newErrors.phone = 'Insira um numero de telefone valido'
    if (!validateCPF(form.cpf)) newErrors.cpf = 'Insira um CPF valido'
    if (!validateEmail(form.email)) newErrors.email = 'Insira um e-mail valido'
    setErrors(newErrors)
    setTouched({ name: true, phone: true, cpf: true, email: true })
    return Object.keys(newErrors).length === 0
  }

  const handleSave = () => {
    if (!validateAll()) {
      onError()
      return
    }
    setUserData(form)
    onSuccess()
    onClose()
  }

  const handleClear = () => {
    setForm({ name: '', phone: '', cpf: '', email: '' })
    setErrors({})
    setTouched({})
  }

  const handleBlur = (field: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }))
    // Validate on blur
    const newErrors = { ...errors }
    if (field === 'name' && !validateName(form.name)) newErrors.name = 'Nome nao pode ser vazio'
    else if (field === 'name') delete newErrors.name
    if (field === 'phone' && !validatePhone(form.phone)) newErrors.phone = 'Insira um numero de telefone valido'
    else if (field === 'phone') delete newErrors.phone
    if (field === 'cpf' && !validateCPF(form.cpf)) newErrors.cpf = 'Insira um CPF valido'
    else if (field === 'cpf') delete newErrors.cpf
    if (field === 'email' && !validateEmail(form.email)) newErrors.email = 'Insira um e-mail valido'
    else if (field === 'email') delete newErrors.email
    setErrors(newErrors)
  }

  const fieldClass = (field: string) =>
    `w-full border rounded-xl px-4 py-3 transition-colors ${
      touched[field] && errors[field]
        ? 'border-red-500'
        : 'border-[#d8d8d8] focus-within:border-[#298ee6]'
    }`

  if (!isOpen) return null

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center"
      onClick={handleOverlayClick}
    >
      <div className="bg-white rounded-3xl p-8 max-w-[540px] w-full mx-4 relative">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <h2 className="font-manrope text-2xl font-bold text-[#1a1a1a]">Meus dados</h2>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-[#f2f2f2] transition-colors text-[#595959]"
          >
            <Dismiss24Regular className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <div className="flex flex-col gap-4 mb-8">
          {/* Nome */}
          <div>
            <div className={fieldClass('name')}>
              <label className="block text-xs text-[#808080] font-manrope mb-0.5">Nome*</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                onBlur={() => handleBlur('name')}
                placeholder="Seu nome completo"
                className="w-full bg-transparent text-base text-[#1a1a1a] font-manrope outline-none"
              />
            </div>
            {touched.name && errors.name && (
              <p className="text-sm text-red-500 font-manrope mt-1">{errors.name}</p>
            )}
          </div>

          {/* Celular + CPF */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className={fieldClass('phone')}>
                <label className="block text-xs text-[#808080] font-manrope mb-0.5">Celular*</label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  onBlur={() => handleBlur('phone')}
                  placeholder="+55 11 99999 9999"
                  className="w-full bg-transparent text-base text-[#1a1a1a] font-manrope outline-none"
                />
              </div>
              {touched.phone && errors.phone && (
                <p className="text-sm text-red-500 font-manrope mt-1">{errors.phone}</p>
              )}
            </div>
            <div>
              <div className={fieldClass('cpf')}>
                <label className="block text-xs text-[#808080] font-manrope mb-0.5">CPF</label>
                <input
                  type="text"
                  value={form.cpf}
                  onChange={(e) => setForm({ ...form, cpf: e.target.value })}
                  onBlur={() => handleBlur('cpf')}
                  placeholder="000.000.000-00"
                  className="w-full bg-transparent text-base text-[#1a1a1a] font-manrope outline-none"
                />
              </div>
              {touched.cpf && errors.cpf && (
                <p className="text-sm text-red-500 font-manrope mt-1">{errors.cpf}</p>
              )}
            </div>
          </div>

          {/* E-mail */}
          <div>
            <div className={fieldClass('email')}>
              <label className="block text-xs text-[#808080] font-manrope mb-0.5">E-mail</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                onBlur={() => handleBlur('email')}
                placeholder="seu@email.com"
                className="w-full bg-transparent text-base text-[#1a1a1a] font-manrope outline-none"
              />
            </div>
            {touched.email && errors.email && (
              <p className="text-sm text-red-500 font-manrope mt-1">{errors.email}</p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between pt-4 border-t border-[#f2f2f2]">
          <button
            type="button"
            onClick={handleClear}
            className="font-manrope text-sm font-semibold text-[#298ee6] hover:underline"
          >
            Limpar
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-8 py-3 bg-[#298ee6] hover:bg-[#2180d0] text-white font-manrope font-semibold text-sm rounded-xl transition-colors"
          >
            Salvar dados
          </button>
        </div>
      </div>
    </div>
  )
}
