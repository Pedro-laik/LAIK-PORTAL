'use client'

import { Dismiss20Regular } from '@fluentui/react-icons'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

/** Filtros extras do hero (fora dos 4 principais): empreendimento, dormitórios, área e vagas. */
export interface MoreFiltersValue {
  quartos: string
  vagas: string
  minArea?: number
  maxArea?: number
  /** Nome do empreendimento. Vira `?q=` na busca (pedido Abyara 05/08/2026). */
  projeto?: string
}

export const EMPTY_MORE_FILTERS: MoreFiltersValue = {
  quartos: '',
  vagas: '',
  minArea: undefined,
  maxArea: undefined,
  projeto: undefined,
}

const QUARTOS_OPTIONS = ['1', '2', '3', '4', '5']
const VAGAS_OPTIONS = ['1', '2', '3', '4']

interface ProjetoItem {
  nome: string
  bairro: string
}

/**
 * Nomes dos empreendimentos, vindos de /api/projetos (que sai do catálogo real).
 * Carrega uma vez por montagem; o endpoint tem cache de 10 min do lado do servidor.
 */
function useProjetos(): ProjetoItem[] {
  const [itens, setItens] = useState<ProjetoItem[]>([])
  useEffect(() => {
    let vivo = true
    fetch('/api/projetos')
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((d) => {
        if (vivo) setItens(d.items ?? [])
      })
      // Lista indisponível não pode quebrar o dropdown: os outros filtros seguem.
      .catch(() => {})
    return () => {
      vivo = false
    }
  }, [])
  return itens
}

/**
 * Campo de empreendimento. São ~107 nomes — lista solta seria inutilizável, então
 * é um campo de digitar que filtra conforme se escreve. O valor só é aceito
 * quando a pessoa escolhe da lista: nome digitado livremente vira busca por
 * texto que não casa com nada e devolve "nenhum resultado".
 */
const ProjetoPicker = ({
  selecionado,
  onSelect,
}: {
  selecionado?: string
  onSelect: (nome?: string) => void
}) => {
  const projetos = useProjetos()
  const [busca, setBusca] = useState('')

  const normal = (s: string) =>
    s
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toLowerCase()

  const filtrados = busca.trim()
    ? projetos.filter((p) => normal(p.nome).includes(normal(busca))).slice(0, 8)
    : []

  if (selecionado) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-xl border border-[#298ee6] bg-[#f0f7fe] px-4 py-2.5">
        <span className="font-manrope text-sm font-semibold text-[#1a1a1a] truncate">
          {selecionado}
        </span>
        <button
          type="button"
          onClick={() => {
            onSelect(undefined)
            setBusca('')
          }}
          aria-label="Remover empreendimento"
          className="shrink-0 font-manrope text-xs font-semibold text-[#298ee6] hover:underline"
        >
          trocar
        </button>
      </div>
    )
  }

  return (
    <div className="relative">
      <input
        type="text"
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        placeholder={
          projetos.length
            ? `Buscar entre ${projetos.length} empreendimentos`
            : 'Carregando empreendimentos...'
        }
        className="w-full rounded-xl border border-[#d8d8d8] px-4 py-2.5 text-sm text-[#1a1a1a] placeholder:text-[#808080] focus:border-[#298ee6] focus:outline-none transition-colors font-manrope"
      />
      {filtrados.length > 0 && (
        <ul className="absolute z-10 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-[#e8e8e8] bg-white py-1 shadow-lg">
          {filtrados.map((p) => (
            <li key={p.nome}>
              <button
                type="button"
                onClick={() => {
                  onSelect(p.nome)
                  setBusca('')
                }}
                className="flex w-full flex-col items-start px-4 py-2 text-left hover:bg-[#f7f8fa] transition-colors"
              >
                <span className="font-manrope text-sm text-[#1a1a1a]">
                  {p.nome}
                </span>
                {p.bairro && (
                  <span className="font-manrope text-xs text-[#808080]">
                    {p.bairro}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

interface MoreFiltersDropdownProps {
  isOpen: boolean
  /** Valor aplicado (mostrado como contador no botão). */
  value: MoreFiltersValue
  onClose: () => void
  onApply: (value: MoreFiltersValue) => void
}

/** Conta quantos filtros extras estão ativos (p/ badge no botão). */
export function countMoreFilters(v: MoreFiltersValue): number {
  let n = 0
  if (v.projeto) n++
  if (v.quartos) n++
  if (v.vagas) n++
  if (v.minArea != null || v.maxArea != null) n++
  return n
}

/* ─── Pílulas de opção única ─── */
const PillGroup = ({
  options,
  selected,
  onSelect,
  suffixLast,
}: {
  options: string[]
  selected: string
  onSelect: (v: string) => void
  /** "+"" no último (ex.: "5+" dormitórios). */
  suffixLast?: boolean
}) => (
  <div className="flex flex-wrap gap-2">
    {options.map((opt, i) => {
      const isLast = i === options.length - 1
      const label = suffixLast && isLast ? `${opt}+` : opt
      const active = selected === opt
      return (
        <button
          key={opt}
          type="button"
          onClick={() => onSelect(active ? '' : opt)}
          className={`min-w-[48px] px-4 py-2 rounded-full border text-sm font-medium font-manrope transition-colors ${
            active
              ? 'bg-[#298ee6] border-[#298ee6] text-white'
              : 'bg-white border-[#d8d8d8] text-[#1a1a1a] hover:border-[#298ee6]'
          }`}
        >
          {label}
        </button>
      )
    })}
  </div>
)

/* ─── Conteúdo (compartilhado entre card desktop e sheet mobile) ─── */
const Body = ({
  draft,
  setDraft,
  onClear,
  onApply,
}: {
  draft: MoreFiltersValue
  setDraft: React.Dispatch<React.SetStateAction<MoreFiltersValue>>
  onClear: () => void
  onApply: () => void
}) => (
  <>
    <div className="flex-1 overflow-y-auto px-6 pb-4 flex flex-col gap-6">
      {/* Empreendimento — primeiro da lista: quem já sabe o nome do produto não
          precisa passar pelos outros filtros. */}
      <div className="flex flex-col gap-3">
        <span className="text-sm font-semibold text-[#1a1a1a] font-manrope">
          Empreendimento
        </span>
        <ProjetoPicker
          selecionado={draft.projeto}
          onSelect={(nome) => setDraft((d) => ({ ...d, projeto: nome }))}
        />
      </div>

      {/* Dormitórios */}
      <div className="flex flex-col gap-3">
        <span className="text-sm font-semibold text-[#1a1a1a] font-manrope">
          Dormitórios
        </span>
        <PillGroup
          options={QUARTOS_OPTIONS}
          selected={draft.quartos}
          onSelect={(v) => setDraft((d) => ({ ...d, quartos: v }))}
          suffixLast
        />
      </div>

      {/* Área */}
      <div className="flex flex-col gap-3">
        <span className="text-sm font-semibold text-[#1a1a1a] font-manrope">
          Área (m²)
        </span>
        <div className="flex items-center gap-3">
          <input
            type="number"
            inputMode="numeric"
            value={draft.minArea ?? ''}
            onChange={(e) =>
              setDraft((d) => ({
                ...d,
                minArea: e.target.value ? Number(e.target.value) : undefined,
              }))
            }
            placeholder="Mín."
            className="w-full rounded-xl border border-[#d8d8d8] px-4 py-2.5 text-sm text-[#1a1a1a] placeholder:text-[#808080] focus:border-[#298ee6] focus:outline-none transition-colors font-manrope"
          />
          <span className="text-sm text-[#808080] font-manrope">até</span>
          <input
            type="number"
            inputMode="numeric"
            value={draft.maxArea ?? ''}
            onChange={(e) =>
              setDraft((d) => ({
                ...d,
                maxArea: e.target.value ? Number(e.target.value) : undefined,
              }))
            }
            placeholder="Máx."
            className="w-full rounded-xl border border-[#d8d8d8] px-4 py-2.5 text-sm text-[#1a1a1a] placeholder:text-[#808080] focus:border-[#298ee6] focus:outline-none transition-colors font-manrope"
          />
        </div>
      </div>

      {/* Vagas */}
      <div className="flex flex-col gap-3">
        <span className="text-sm font-semibold text-[#1a1a1a] font-manrope">
          Vagas
        </span>
        <PillGroup
          options={VAGAS_OPTIONS}
          selected={draft.vagas}
          onSelect={(v) => setDraft((d) => ({ ...d, vagas: v }))}
          suffixLast
        />
      </div>
    </div>

    {/* Footer */}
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
  </>
)

export const MoreFiltersDropdown = ({
  isOpen,
  value,
  onClose,
  onApply,
}: MoreFiltersDropdownProps) => {
  const [mounted, setMounted] = useState(false)
  const [draft, setDraft] = useState<MoreFiltersValue>(value)

  useEffect(() => {
    setMounted(true)
  }, [])

  // Sincroniza o rascunho com o valor aplicado toda vez que abre.
  useEffect(() => {
    if (isOpen) setDraft(value)
  }, [isOpen, value])

  // Click-outside (desktop) — fecha sem aplicar.
  useEffect(() => {
    if (!isOpen) return
    const handleClickOutside = (e: MouseEvent) => {
      if (window.matchMedia('(max-width: 639px)').matches) return
      const target = e.target as Element | null
      if (target?.closest('[data-more-filters]')) return
      onClose()
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isOpen, onClose])

  // Trava scroll no mobile.
  useEffect(() => {
    if (!isOpen) return
    const mq = window.matchMedia('(max-width: 639px)')
    if (mq.matches) {
      document.body.style.overflow = 'hidden'
      return () => {
        document.body.style.overflow = ''
      }
    }
  }, [isOpen])

  const handleClear = () => setDraft(EMPTY_MORE_FILTERS)
  const handleApply = () => onApply(draft)

  const mobileSheet =
    isOpen && mounted
      ? createPortal(
          <div className="sm:hidden">
            <style>{`
              @keyframes more-sheet-up {
                from { transform: translateY(100%); }
                to   { transform: translateY(0); }
              }
            `}</style>
            <div
              className="fixed inset-0 bg-black/40 z-[49]"
              onClick={onClose}
            />
            <div
              data-more-filters
              className="fixed bottom-0 left-0 right-0 z-50 bg-white rounded-t-3xl flex flex-col"
              style={{
                maxHeight: '80dvh',
                animation: 'more-sheet-up 0.25s ease-out',
              }}
            >
              <div className="flex justify-center pt-3 pb-1 shrink-0">
                <div className="w-10 h-1 rounded-full bg-[#d8d8d8]" />
              </div>
              <div className="flex items-center justify-between px-6 pt-3 pb-4 shrink-0">
                <h3 className="font-manrope text-2xl font-bold text-[#1a1a1a]">
                  Mais filtros
                </h3>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-10 h-10 rounded-full bg-[#f2f2f2] flex items-center justify-center text-[#595959] hover:bg-[#e8e8e8] transition-colors"
                >
                  <Dismiss20Regular />
                </button>
              </div>
              <Body
                draft={draft}
                setDraft={setDraft}
                onClear={handleClear}
                onApply={handleApply}
              />
            </div>
          </div>,
          document.body,
        )
      : null

  if (!isOpen) return <>{mobileSheet}</>

  return (
    <>
      {mobileSheet}
      {/* Desktop: card abrindo pra baixo (pedido Abyara: filtros abrem p/ baixo). */}
      <div
        data-more-filters
        className="hidden sm:flex sm:flex-col absolute right-0 top-full mt-2 w-[360px] max-h-[min(80vh,480px)] bg-white rounded-2xl shadow-[0px_4px_24px_rgba(0,0,0,0.12)] z-50 overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 pt-6 pb-4 shrink-0">
          <h3 className="font-manrope text-xl font-bold text-[#1a1a1a]">
            Mais filtros
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-[#f2f2f2] flex items-center justify-center text-[#595959] hover:bg-[#e8e8e8] transition-colors"
          >
            <Dismiss20Regular />
          </button>
        </div>
        <Body
          draft={draft}
          setDraft={setDraft}
          onClear={handleClear}
          onApply={handleApply}
        />
      </div>
    </>
  )
}
