'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Dismiss20Regular } from '@fluentui/react-icons'

interface FilterOption {
  label: string
  value: string
}

interface FilterDropdownCardProps {
  title: string
  options: FilterOption[]
  selected: string[]
  isOpen: boolean
  onClose: () => void
  onSelect: (value: string) => void
  onClear: () => void
  onApply: () => void
  /**
   * Modo single-select: clicar numa opção JÁ aplica e fecha (sem botão "Aplicar").
   * Resolve o "filtro não funciona / menu fecha" — o usuário clica e o filtro vale
   * na hora. Quando true, `onPick` recebe o valor escolhido.
   */
  singleSelect?: boolean
  onPick?: (value: string) => void
  /**
   * Direção de abertura do card no desktop. 'up' abre pra cima (bottom-full) —
   * usado no hero, onde a barra fica no rodapé da imagem e abrir pra baixo jogava
   * o "Aplicar" pra fora da dobra. Padrão 'down' (busca, barra no topo).
   */
  openUp?: boolean
}

const Checkbox = ({ checked }: { checked: boolean }) => (
  <div
    className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-colors flex-shrink-0 ${
      checked
        ? 'bg-[#298ee6] border-[#298ee6]'
        : 'border-[#d8d8d8] bg-white'
    }`}
  >
    {checked && (
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
        <path
          d="M3 7L6 10L11 4"
          stroke="white"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    )}
  </div>
)

export const FilterDropdownCard = ({
  title,
  options,
  selected,
  isOpen,
  onClose,
  onSelect,
  onClear,
  onApply,
  singleSelect = false,
  onPick,
  openUp = false,
}: FilterDropdownCardProps) => {
  const cardRef = useRef<HTMLDivElement>(null)
  const [mounted, setMounted] = useState(false)

  // Single-select: aplica na hora e fecha.
  const handleOptionClick = (value: string) => {
    if (singleSelect && onPick) {
      onPick(value)
      onClose()
    } else {
      onSelect(value)
    }
  }

  // Only render portal after mount (avoid SSR mismatch)
  useEffect(() => { setMounted(true) }, [])

  // Click-outside for desktop dropdown
  // Click-outside only applies to the desktop dropdown card.
  // On mobile the sheet is closed via the overlay tap or the X button.
  useEffect(() => {
    if (!isOpen) return
    const handleClickOutside = (e: MouseEvent) => {
      // Don't run on mobile viewports — the portal sheet handles its own dismissal
      if (window.matchMedia('(max-width: 639px)').matches) return
      // À prova de portal: fecha só se o clique não caiu em NENHUM surface do
      // dropdown (card desktop OU sheet). `contains` no cardRef falhava com o
      // portal e fechava no mousedown antes do onClick da opção ("filtro não
      // aplica / menu fecha"). `closest` sobe pela árvore real do alvo.
      const target = e.target as Element | null
      if (target?.closest('[data-filter-dropdown]')) return
      onClose()
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isOpen, onClose])

  // Lock body scroll on mobile when open
  useEffect(() => {
    if (!isOpen) return
    const mq = window.matchMedia('(max-width: 639px)')
    if (mq.matches) {
      document.body.style.overflow = 'hidden'
      return () => { document.body.style.overflow = '' }
    }
  }, [isOpen])

  /* ─── Mobile bottom sheet (rendered via Portal into document.body) ───
     By escaping the scroll container's DOM subtree, native pointer events
     from the sheet will never bubble up to the drag-scroll hook.         */
  const mobileSheet = isOpen && mounted ? createPortal(
    <div className="sm:hidden">
      <style>{`
        @keyframes sheet-up {
          from { transform: translateY(100%); }
          to   { transform: translateY(0); }
        }
      `}</style>

      {/* Dark overlay */}
      <div
        className="fixed inset-0 bg-black/40 z-[49]"
        onClick={onClose}
      />

      {/* Sheet */}
      <div
        data-filter-dropdown
        className="fixed bottom-0 left-0 right-0 z-50 bg-white rounded-t-3xl flex flex-col"
        style={{ maxHeight: '80dvh', animation: 'sheet-up 0.25s ease-out' }}
      >
        {/* Drag handle pill */}
        <div className="flex justify-center pt-3 pb-1 shrink-0">
          <div className="w-10 h-1 rounded-full bg-[#d8d8d8]" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-3 pb-4 shrink-0">
          <h3 className="font-manrope text-2xl font-bold text-[#1a1a1a]">
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-[#f2f2f2] flex items-center justify-center text-[#595959] hover:bg-[#e8e8e8] transition-colors"
          >
            <Dismiss20Regular />
          </button>
        </div>

        {/* Options */}
        <div className="flex-1 overflow-y-auto px-6 pb-2">
          {options.map((option) => {
            const isChecked = selected.includes(option.value)
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => handleOptionClick(option.value)}
                className="w-full flex items-center gap-4 py-4 border-b border-[#f2f2f2] last:border-b-0 text-left active:opacity-70 transition-opacity"
              >
                <Checkbox checked={isChecked} />
                <span className="font-manrope text-base font-medium text-[#1a1a1a]">
                  {option.label}
                </span>
              </button>
            )
          })}
        </div>

        {/* Footer — só no modo multi-select (single-select aplica no clique) */}
        {!singleSelect && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-[#f2f2f2] bg-white shrink-0 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
            <button
              type="button"
              onClick={onClear}
              className="font-manrope text-base font-semibold text-[#298ee6] hover:text-[#2180d0] transition-colors"
            >
              Limpar
            </button>
            <button
              type="button"
              onClick={onApply}
              className="px-8 py-3 rounded-xl bg-[#298ee6] text-white font-manrope text-base font-semibold hover:bg-[#2180d0] transition-colors"
            >
              Aplicar
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body
  ) : null

  if (!isOpen) return <>{mobileSheet}</>

  return (
    <>
      {/* Mobile sheet rendered in portal (outside scroll container DOM) */}
      {mobileSheet}

      {/* Desktop: dropdown card positioned below button.
          flex-col + max-h + opções roláveis: a barra fica no rodapé do hero, então
          um painel alto (ex.: Preço, 7 opções) empurraria o "Aplicar" pra longe /
          fora da dobra. Aqui o card é limitado e o rodapé fica fixo embaixo,
          rolando só a lista de opções. */}
      <div
        ref={cardRef}
        data-filter-dropdown
        className={`hidden sm:flex sm:flex-col absolute left-0 w-[320px] max-h-[min(80vh,440px)] bg-white rounded-2xl shadow-[0px_4px_24px_rgba(0,0,0,0.12)] z-50 overflow-hidden ${
          openUp ? 'bottom-full mb-2' : 'top-full mt-2'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-6 pb-4 shrink-0">
          <h3 className="font-manrope text-xl font-bold text-[#1a1a1a]">
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-[#f2f2f2] flex items-center justify-center text-[#595959] hover:bg-[#e8e8e8] transition-colors"
          >
            <Dismiss20Regular />
          </button>
        </div>

        {/* Options */}
        <div className="px-6 pb-4 flex-1 overflow-y-auto">
          {options.map((option) => {
            const isChecked = selected.includes(option.value)
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => handleOptionClick(option.value)}
                className="w-full flex items-center gap-4 py-4 border-b border-[#f2f2f2] last:border-b-0 text-left hover:opacity-80 transition-opacity"
              >
                <Checkbox checked={isChecked} />
                <span className="font-manrope text-base font-medium text-[#1a1a1a]">
                  {option.label}
                </span>
              </button>
            )
          })}
        </div>

        {/* Footer — só no modo multi-select (single-select aplica no clique) */}
        {!singleSelect && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-[#f2f2f2] shrink-0 bg-white">
            <button
              type="button"
              onClick={onClear}
              className="font-manrope text-base font-semibold text-[#298ee6] hover:text-[#2180d0] transition-colors"
            >
              Limpar
            </button>
            <button
              type="button"
              onClick={onApply}
              className="px-8 py-3 rounded-xl bg-[#298ee6] text-white font-manrope text-base font-semibold hover:bg-[#2180d0] transition-colors"
            >
              Aplicar
            </button>
          </div>
        )}
      </div>
    </>
  )
}
