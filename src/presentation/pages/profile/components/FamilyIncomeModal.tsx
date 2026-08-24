'use client'

import { useState, useRef, useEffect } from 'react'
import { Dismiss24Regular, ChevronDown16Regular } from '@fluentui/react-icons'
import { useProfile, type FamilyData } from '@/presentation/contexts/ProfileContext'

interface FamilyIncomeModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

/* ── Option configs ── */
const MARITAL_OPTIONS = ['Solteiro(a)', 'Casado(a)', 'Divorciado(a)', 'Viuvo(a)', 'Uniao Estavel']
const WORK_MODEL_OPTIONS = ['Hibrido', 'Presencial', 'Home office']
const WORK_REGIME_OPTIONS = ['Pessoa Fisica (CLT)', 'Pessoa Juridica (Autonomo)', 'Beneficiario', 'Aposentado']

/* ── Counter widget (- value +) ── */
const CounterWidget = ({
  value,
  displayValue,
  onDecrement,
  onIncrement,
}: {
  value: number | string
  displayValue: string
  onDecrement: () => void
  onIncrement: () => void
}) => (
  <div className="flex items-center gap-0 border border-[#e8e8e8] rounded-full overflow-hidden">
    <button
      type="button"
      onClick={onDecrement}
      className="w-9 h-9 flex items-center justify-center text-[#808080] hover:bg-[#f2f2f2] transition-colors"
    >
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
        <path d="M5 8h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    </button>
    <span className="min-w-[70px] text-center font-manrope text-sm font-medium text-[#1a1a1a] select-none">
      {displayValue}
    </span>
    <button
      type="button"
      onClick={onIncrement}
      className="w-9 h-9 flex items-center justify-center text-[#1a1a1a] hover:bg-[#f2f2f2] transition-colors"
    >
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
        <path d="M8 5v6M5 8h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    </button>
  </div>
)

/* ── Checkbox row with counter ── */
const CheckboxCounterRow = ({
  label,
  checked,
  count,
  onToggle,
  onCountChange,
}: {
  label: string
  checked: boolean | null
  count: number
  onToggle: () => void
  onCountChange: (count: number) => void
}) => (
  <div className="flex items-center justify-between py-3">
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={onToggle}
        className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-colors ${
          checked
            ? 'border-[#298ee6] bg-[#298ee6]'
            : 'border-[#d8d8d8] bg-white hover:border-[#298ee6]'
        }`}
      >
        {checked && (
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M3 7.5L5.5 10L11 4" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </button>
      <span className="font-manrope text-base text-[#1a1a1a]">{label}</span>
    </div>
    <CounterWidget
      value={count}
      displayValue={(!count || count === 0) ? 'Qualquer' : String(count)}
      onDecrement={() => onCountChange(Math.max(0, (count || 0) - 1))}
      onIncrement={() => onCountChange(Math.min(100, (count || 0) + 1))}
    />
  </div>
)

/* ── Currency formatter ── */
function formatCurrency(value: string): string {
  // Strip everything except digits
  const digits = value.replace(/\D/g, '')
  if (!digits) return ''
  // Convert to number (cents → reais)
  const num = parseInt(digits, 10)
  // Cap at R$ 999.999 (99999900 cents)
  const capped = Math.min(num, 99999900)
  // Format as BRL
  const reais = capped / 100
  return reais.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2 })
}

function parseCurrencyToRaw(formatted: string): string {
  // Store as the formatted string itself
  return formatted
}

/* ── Styled input field ── */
const InputField = ({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
}) => (
  <div className="flex-1 min-w-0">
    <div className="border border-[#e8e8e8] rounded-xl px-4 py-2.5 focus-within:border-[#298ee6] transition-colors">
      <label className="block font-manrope text-[11px] text-[#808080] mb-0.5">{label}</label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full font-manrope text-sm font-medium text-[#1a1a1a] bg-transparent outline-none placeholder:text-[#b0b0b0]"
      />
    </div>
  </div>
)

/* ── Currency input field with BRL formatting ── */
const CurrencyField = ({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
}) => {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value
    const formatted = formatCurrency(raw)
    onChange(formatted)
  }

  return (
    <div className="flex-1 min-w-0">
      <div className="border border-[#e8e8e8] rounded-xl px-4 py-2.5 focus-within:border-[#298ee6] transition-colors">
        <label className="block font-manrope text-[11px] text-[#808080] mb-0.5">{label}</label>
        <input
          type="text"
          inputMode="numeric"
          value={value}
          onChange={handleChange}
          placeholder={placeholder || 'R$ 0,00'}
          className="w-full font-manrope text-sm font-medium text-[#1a1a1a] bg-transparent outline-none placeholder:text-[#b0b0b0]"
        />
      </div>
    </div>
  )
}

/* ── Styled select/dropdown field ── */
const SelectField = ({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: string[]
  onChange: (v: string) => void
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

  return (
    <div className="flex-1 min-w-0 relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={`w-full border rounded-xl px-4 py-2.5 text-left transition-colors ${
          open ? 'border-[#298ee6]' : 'border-[#e8e8e8]'
        }`}
      >
        <span className="block font-manrope text-[11px] text-[#808080] mb-0.5">{label}</span>
        <div className="flex items-center justify-between">
          <span className={`font-manrope text-sm font-medium ${value ? 'text-[#1a1a1a]' : 'text-[#b0b0b0]'}`}>
            {value || 'Selecione'}
          </span>
          <ChevronDown16Regular className={`size-4 text-[#808080] transition-transform ${open ? 'rotate-180' : ''}`} />
        </div>
      </button>
      {open && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-xl border border-[#e8e8e8] shadow-lg z-20 py-1 max-h-[200px] overflow-y-auto">
          {options.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => {
                onChange(opt)
                setOpen(false)
              }}
              className={`w-full text-left px-4 py-2.5 font-manrope text-sm transition-colors ${
                value === opt ? 'bg-[#f0f7ff] text-[#298ee6] font-semibold' : 'text-[#1a1a1a] hover:bg-[#f2f2f2]'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/** Ensure count fields are valid numbers (guards against NaN from old localStorage) */
function sanitizeCounts(data: FamilyData): FamilyData {
  return {
    ...data,
    childrenCount: Number(data.childrenCount) || 0,
    wantsChildrenCount: Number(data.wantsChildrenCount) || 0,
    petsCount: Number(data.petsCount) || 0,
    wantsPetsCount: Number(data.wantsPetsCount) || 0,
  }
}

export function FamilyIncomeModal({ isOpen, onClose, onSuccess }: FamilyIncomeModalProps) {
  const overlayRef = useRef<HTMLDivElement>(null)
  const { familyData, setFamilyData } = useProfile()
  const [form, setForm] = useState<FamilyData>(sanitizeCounts(familyData))

  useEffect(() => {
    if (isOpen) setForm(sanitizeCounts(familyData))
  }, [isOpen, familyData])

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

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === overlayRef.current) onClose()
  }

  const handleSave = () => {
    setFamilyData(form)
    onSuccess()
    onClose()
  }

  const handleClear = () => {
    setForm({
      maritalStatus: '',
      hasChildren: null,
      childrenCount: 0,
      wantsChildren: null,
      wantsChildrenCount: 0,
      hasPets: null,
      petsCount: 0,
      wantsPets: null,
      wantsPetsCount: 0,
      income: '',
      workModel: '',
      workRegime: '',
      spouseIncome: '',
      spouseWorkModel: '',
      spouseWorkRegime: '',
    })
  }

  /* Marital status stepper */
  const maritalIndex = form.maritalStatus ? MARITAL_OPTIONS.indexOf(form.maritalStatus) : -1
  const maritalDisplay = form.maritalStatus || 'Qualquer'
  const handleMaritalDecrement = () => {
    if (maritalIndex <= 0) {
      setForm({ ...form, maritalStatus: '' })
    } else {
      setForm({ ...form, maritalStatus: MARITAL_OPTIONS[maritalIndex - 1] })
    }
  }
  const handleMaritalIncrement = () => {
    if (maritalIndex < MARITAL_OPTIONS.length - 1) {
      setForm({ ...form, maritalStatus: MARITAL_OPTIONS[maritalIndex + 1] })
    }
  }

  if (!isOpen) return null

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center"
      onClick={handleOverlayClick}
    >
      <div className="bg-white rounded-3xl max-w-[640px] w-full mx-4 relative max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-8 pb-0">
          <h2 className="font-manrope text-2xl font-bold text-[#1a1a1a]">Familia e renda</h2>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-[#f2f2f2] transition-colors text-[#595959]"
          >
            <Dismiss24Regular className="w-5 h-5" />
          </button>
        </div>

        {/* Content — scrollable */}
        <div className="flex-1 overflow-y-auto px-8 py-6">
          {/* ═══ Familia ═══ */}
          <h3 className="font-manrope text-base font-bold text-[#1a1a1a] mb-4">Familia</h3>

          {/* Estado civil row */}
          <div className="flex items-center justify-between py-3">
            <span className="font-manrope text-base text-[#1a1a1a]">Estado civil</span>
            <CounterWidget
              value={maritalDisplay}
              displayValue={maritalDisplay}
              onDecrement={handleMaritalDecrement}
              onIncrement={handleMaritalIncrement}
            />
          </div>

          {/* Tem filhos? */}
          <CheckboxCounterRow
            label="Tem filhos?"
            checked={form.hasChildren}
            count={form.childrenCount}
            onToggle={() => setForm({ ...form, hasChildren: form.hasChildren === true ? null : true, childrenCount: form.hasChildren === true ? 0 : form.childrenCount })}
            onCountChange={(c) => setForm({ ...form, childrenCount: c, hasChildren: c > 0 ? true : form.hasChildren })}
          />

          {/* Quer ter filhos? */}
          <CheckboxCounterRow
            label="Quer ter filhos?"
            checked={form.wantsChildren}
            count={form.wantsChildrenCount}
            onToggle={() => setForm({ ...form, wantsChildren: form.wantsChildren === true ? null : true, wantsChildrenCount: form.wantsChildren === true ? 0 : form.wantsChildrenCount })}
            onCountChange={(c) => setForm({ ...form, wantsChildrenCount: c, wantsChildren: c > 0 ? true : form.wantsChildren })}
          />

          {/* Tem pet? */}
          <CheckboxCounterRow
            label="Tem pet?"
            checked={form.hasPets}
            count={form.petsCount}
            onToggle={() => setForm({ ...form, hasPets: form.hasPets === true ? null : true, petsCount: form.hasPets === true ? 0 : form.petsCount })}
            onCountChange={(c) => setForm({ ...form, petsCount: c, hasPets: c > 0 ? true : form.hasPets })}
          />

          {/* Quer ter pet? */}
          <CheckboxCounterRow
            label="Quer ter pet?"
            checked={form.wantsPets}
            count={form.wantsPetsCount}
            onToggle={() => setForm({ ...form, wantsPets: form.wantsPets === true ? null : true, wantsPetsCount: form.wantsPets === true ? 0 : form.wantsPetsCount })}
            onCountChange={(c) => setForm({ ...form, wantsPetsCount: c, wantsPets: c > 0 ? true : form.wantsPets })}
          />

          <hr className="border-[#f2f2f2] my-6" />

          {/* ═══ Sua renda ═══ */}
          <h3 className="font-manrope text-base font-bold text-[#1a1a1a] mb-4">Sua renda</h3>

          <div className="flex gap-3 mb-6">
            <CurrencyField
              label="Salario (aprox)"
              value={form.income}
              onChange={(v) => setForm({ ...form, income: v })}
            />
            <SelectField
              label="Esquema"
              value={form.workModel}
              options={WORK_MODEL_OPTIONS}
              onChange={(v) => setForm({ ...form, workModel: v })}
            />
            <SelectField
              label="Regime"
              value={form.workRegime}
              options={WORK_REGIME_OPTIONS}
              onChange={(v) => setForm({ ...form, workRegime: v })}
            />
          </div>

          <hr className="border-[#f2f2f2] my-6" />

          {/* ═══ Seu conjuge ═══ */}
          <h3 className="font-manrope text-base font-bold text-[#1a1a1a] mb-4">Seu conjuge</h3>

          <div className="flex gap-3">
            <CurrencyField
              label="Salario (aprox)"
              value={form.spouseIncome}
              onChange={(v) => setForm({ ...form, spouseIncome: v })}
            />
            <SelectField
              label="Esquema"
              value={form.spouseWorkModel}
              options={WORK_MODEL_OPTIONS}
              onChange={(v) => setForm({ ...form, spouseWorkModel: v })}
            />
            <SelectField
              label="Regime"
              value={form.spouseWorkRegime}
              options={WORK_REGIME_OPTIONS}
              onChange={(v) => setForm({ ...form, spouseWorkRegime: v })}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-8 py-5 border-t border-[#f2f2f2]">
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
