'use client'

import type { IProperty } from '@/domain/models'
import { siteSections } from '@/infra/config/siteSections'
import { fetchProperties } from '@/infra/services/api'
import { defaultAssistant } from '@/presentation/config/assistant'
import { type HomeTab, homeTabs } from '@/presentation/config/homeTabs'
import { usePropertyActions } from '@/presentation/contexts/PropertyActionsContext'
import {
  ChevronLeft24Regular,
  ChevronRight24Regular,
} from '@fluentui/react-icons'
import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { PropertyCard } from '../PropertyCard/PropertyCard'

// Abas por tenant: Lançamentos/Prontos (categoria) no Abyara; Venda/Locação
// (finalidade) no Prontos. Ver homeTabs().
const TABS: HomeTab[] = homeTabs()

/**
 * Hook: mouse-drag-to-scroll for desktop only.
 * On touch devices, native overflow scroll handles swipe.
 * Prevents accidental link clicks when mouse-dragging.
 */
function useMouseDragScroll(ref: React.RefObject<HTMLDivElement | null>) {
  const isDragging = useRef(false)
  const startX = useRef(0)
  const scrollStart = useRef(0)
  const hasMoved = useRef(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    // Only handle mouse events — let native touch scroll work on mobile
    const onMouseDown = (e: MouseEvent) => {
      if (e.button !== 0) return
      isDragging.current = true
      hasMoved.current = false
      startX.current = e.clientX
      scrollStart.current = el.scrollLeft
      el.style.cursor = 'grabbing'
      el.style.userSelect = 'none'
      el.style.scrollSnapType = 'none'
    }

    const onMouseMove = (e: MouseEvent) => {
      if (!isDragging.current) return
      e.preventDefault()
      const dx = e.clientX - startX.current
      if (Math.abs(dx) > 5) hasMoved.current = true
      el.scrollLeft = scrollStart.current - dx
    }

    const onMouseUp = () => {
      if (!isDragging.current) return
      isDragging.current = false
      el.style.cursor = ''
      el.style.userSelect = ''
      el.style.scrollSnapType = 'x mandatory'
    }

    // Prevent clicks on links when user was mouse-dragging
    const onClick = (e: MouseEvent) => {
      if (hasMoved.current) {
        e.preventDefault()
        e.stopPropagation()
        hasMoved.current = false
      }
    }

    el.addEventListener('mousedown', onMouseDown)
    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
    el.addEventListener('click', onClick, true)

    return () => {
      el.removeEventListener('mousedown', onMouseDown)
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
      el.removeEventListener('click', onClick, true)
    }
  }, [ref])
}

/**
 * Ate quantos imoveis a secao fica em UMA fileira. O grid tem fluxo em coluna
 * (as duas fileiras rolam juntas), entao com poucos itens ele empilha na
 * vertical e deixa a faixa vazia a direita -- foi o que o Ygor viu em 21/08 na
 * aba "Breve Lancamento". 5 = as colunas que cabem no xl; a segunda fileira so
 * entra quando existe imovel sobrando pra ela.
 */
const UMA_FILEIRA_ATE = 5

export const PropertyListingSection = () => {
  const [activeTab, setActiveTab] = useState<HomeTab>(TABS[0])
  const [properties, setProperties] = useState<IProperty[]>([])
  const [loading, setLoading] = useState(true)
  const scrollRef = useRef<HTMLDivElement>(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(true)
  const { discardIds } = usePropertyActions()

  // Enable mouse-drag-to-scroll on desktop (native touch scroll works on mobile)
  useMouseDragScroll(scrollRef)

  useEffect(() => {
    let cancelled = false

    const loadProperties = async () => {
      try {
        setLoading(true)
        const result = await fetchProperties({
          ...activeTab.filter,
          page: 1,
          // 24 = duas fileiras cheias no desktop (pedido Abyara 04/08 — Ygor:
          // "incluir mais uma linha de produtos em Nossa seleção").
          perPage: 24,
        })
        if (!cancelled) setProperties(result.properties)
      } catch {
        if (!cancelled) setProperties([])
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadProperties()

    return () => {
      cancelled = true
    }
  }, [activeTab])

  const visibleProperties = useMemo(
    () => properties.filter((p) => !discardIds.has(p.id)),
    [properties, discardIds],
  )

  const checkScroll = useCallback(() => {
    const el = scrollRef.current
    if (!el) return
    setCanScrollLeft(el.scrollLeft > 4)
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4)
  }, [])

  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    el.scrollTo({ left: 0 })
    requestAnimationFrame(checkScroll)
  }, [activeTab, checkScroll])

  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    checkScroll()
    el.addEventListener('scroll', checkScroll, { passive: true })
    window.addEventListener('resize', checkScroll)
    return () => {
      el.removeEventListener('scroll', checkScroll)
      window.removeEventListener('resize', checkScroll)
    }
  }, [checkScroll, visibleProperties])

  const scroll = (direction: 'left' | 'right') => {
    const el = scrollRef.current
    if (!el) return
    const cardWidth = el.querySelector(':scope > div')?.clientWidth ?? 300
    const amount = cardWidth + 32
    el.scrollBy({
      left: direction === 'left' ? -amount : amount,
      behavior: 'smooth',
    })
  }

  const handleTabChange = useCallback((tab: HomeTab) => {
    setActiveTab(tab)
    // As abas não trocam o assistente: mantêm o padrão do tenant (Gaby no
    // Abyara, May no Prontos). Redispara pra reafirmar caso algo tenha mudado.
    window.dispatchEvent(
      new CustomEvent('assistant-change', { detail: defaultAssistant() }),
    )
  }, [])

  if (!siteSections.selecao.enabled) return null

  return (
    <section className="bg-white py-8">
      <div className="max-w-[2000px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-6 items-center">
        <h2 className="font-bold text-2xl leading-8 tracking-[-0.8px] text-[#1a1a1a] text-center w-full">
          {siteSections.selecao.title}
        </h2>

        {/* Tabs + Ver todos */}
        <div className="flex flex-col sm:flex-row gap-3 items-center justify-center relative w-full">
          {/* Scroller: com 4 abas ("Breve Lançamento" é longo) a régua de pills
              não cabe em tela de 375px. Rola na horizontal em vez de vazar. */}
          <div className="w-full sm:w-auto max-w-full overflow-x-auto text-center [&::-webkit-scrollbar]:hidden">
            <div className="bg-white border border-[#d8d8d8] inline-flex items-center justify-center p-1 rounded-3xl">
              {TABS.map((tab) => (
                <button
                  key={tab.label}
                  type="button"
                  onClick={() => handleTabChange(tab)}
                  className={`px-3 sm:px-4 py-1 rounded-3xl text-sm sm:text-base font-medium leading-6 tracking-[-0.4px] transition-all whitespace-nowrap ${
                    activeTab.label === tab.label
                      ? 'bg-[#298ee6] text-white'
                      : 'text-[#808080]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
          <Link
            href={`/busca?${activeTab.query}`}
            prefetch={false}
            className="sm:absolute sm:right-0 sm:top-1/2 sm:-translate-y-1/2 font-bold text-sm sm:text-base leading-6 tracking-[-0.4px] text-[#298ee6] whitespace-nowrap no-underline"
          >
            Ver todos
          </Link>
        </div>

        {/* Cards carousel — drag/swipe on mobile, scroll arrows on desktop */}
        <div className="relative w-full overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-[#808080] font-manrope text-sm">
              Carregando imoveis...
            </div>
          ) : visibleProperties.length > 0 ? (
            <div
              ref={scrollRef}
              data-carousel=""
              // Duas fileiras no desktop (pedido Abyara 04/08 — Ygor: "incluir
              // mais uma linha de produtos"). Grid com fluxo em coluna: as duas
              // fileiras rolam juntas, então arrasto, setas e snap continuam
              // funcionando como antes. No mobile fica UMA fileira — duas
              // deixariam a seção com ~600px de altura no celular.
              className={`grid grid-flow-col ${
                visibleProperties.length <= UMA_FILEIRA_ATE
                  ? 'grid-rows-1'
                  : 'grid-rows-1 sm:grid-rows-2'
              }  auto-cols-[75vw] sm:auto-cols-[calc((100%-96px)/4)] xl:auto-cols-[calc((100%-128px)/5)] gap-4 sm:gap-8 items-start w-full overflow-x-scroll snap-x snap-mandatory [&::-webkit-scrollbar]:hidden select-none`}
              style={{
                scrollbarWidth: 'none',
                msOverflowStyle: 'none',
                WebkitOverflowScrolling: 'touch',
                touchAction: 'pan-x',
                overscrollBehaviorX: 'contain',
              }}
            >
              {visibleProperties.map((property) => (
                // A largura do card agora vem do `auto-cols-*` do grid.
                <div key={property.id} className="snap-start">
                  <PropertyCard property={property} />
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-center py-16 text-[#808080] font-manrope text-sm">
              Nenhum imóvel disponível para {activeTab.label.toLowerCase()} no
              momento.
            </div>
          )}

          {/* Right arrow — desktop only */}
          {canScrollRight && visibleProperties.length > 0 && (
            <button
              type="button"
              onClick={() => scroll('right')}
              aria-label="Próximo"
              className="hidden sm:flex absolute right-2 top-[130px] -translate-y-1/2 z-10 size-11 items-center justify-center rounded-full bg-[#298ee6] text-white shadow-md cursor-pointer hover:bg-[#2180d0] transition-colors"
            >
              <ChevronRight24Regular className="w-5 h-5" />
            </button>
          )}

          {/* Left arrow — desktop only */}
          {canScrollLeft && visibleProperties.length > 0 && (
            <button
              type="button"
              onClick={() => scroll('left')}
              aria-label="Anterior"
              className="hidden sm:flex absolute left-2 top-[130px] -translate-y-1/2 z-10 size-11 items-center justify-center rounded-full bg-white/95 text-[#1a1a1a] shadow-md cursor-pointer hover:bg-white transition-colors"
            >
              <ChevronLeft24Regular className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>
    </section>
  )
}
