'use client'

import Link from 'next/link'
import { useEffect, useRef } from 'react'

interface CategoryCard {
  id: number
  title: string
  image: string
  href: string
  external?: boolean
}

// Fotos de prédio (fachada/perspectiva) do R2 — cropam bem em card retrato
// (os banners largos do Destaque ficavam quebrados aqui).
const CATEGORIES: CategoryCard[] = [
  {
    id: 1,
    title: 'Lancamentos Abyara',
    image:
      'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/0-PLANIK-JAC-Fachada_02_HR-scaled_20230203175837695.webp',
    href: '/busca?purpose=comprar',
  },
  {
    id: 2,
    title: 'Moema e Zona Sul',
    image:
      'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/01-CWHG-Pio%20XII-Voo%20Fachada-R02_20230710180938002.webp',
    href: '/busca?neighborhood=Moema',
  },
  {
    id: 3,
    title: 'Resorts e alto padrao',
    image:
      'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/01-Magik%20-%20Brigadeiro-Fachada-R03E_20250609201335498.webp',
    href: '/busca?purpose=comprar',
  },
  {
    id: 4,
    title: 'Oportunidades em destaque',
    image:
      'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/02_FACHADA_R10_HD-R00_20240829201510876.webp',
    href: '/busca',
  },
]

const CardContent = ({ cat }: { cat: CategoryCard }) => (
  <>
    <img
      src={cat.image}
      alt={cat.title}
      className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
      draggable={false}
    />
    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
    <div className="absolute bottom-0 left-0 right-0 p-4">
      <h3 className="text-white text-sm font-bold leading-tight mb-2">
        {cat.title}
      </h3>
      <span className="flex items-center gap-1.5 bg-black/40 group-hover:bg-black/60 text-white text-[11px] font-medium px-3 py-1.5 rounded-lg border border-white/30 transition-colors backdrop-blur-sm w-fit">
        Ver mais
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <line x1="5" y1="12" x2="19" y2="12" />
          <polyline points="12 5 19 12 12 19" />
        </svg>
      </span>
    </div>
  </>
)

/**
 * Hook: mouse-drag-to-scroll for desktop only.
 * Native touch scroll handles mobile swipe.
 */
function useMouseDragScroll(ref: React.RefObject<HTMLDivElement | null>) {
  const isDragging = useRef(false)
  const startX = useRef(0)
  const scrollStart = useRef(0)
  const hasMoved = useRef(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return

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

export const FeaturedCategories = () => {
  const mobileScrollRef = useRef<HTMLDivElement>(null)
  useMouseDragScroll(mobileScrollRef)

  return (
    <section className="py-10 px-4 lg:px-8 max-w-[1440px] mx-auto">
      {/* Mobile: horizontal scroll carousel with drag/swipe */}
      <div
        ref={mobileScrollRef}
        className="flex gap-4 overflow-x-scroll snap-x snap-mandatory [&::-webkit-scrollbar]:hidden md:hidden select-none"
        style={{
          scrollbarWidth: 'none',
          WebkitOverflowScrolling: 'touch',
          touchAction: 'pan-x',
          overscrollBehaviorX: 'contain',
        }}
      >
        {CATEGORIES.map((cat) =>
          cat.external ? (
            <a
              key={cat.id}
              href={cat.href}
              target="_blank"
              rel="noopener noreferrer"
              className="relative rounded-2xl overflow-hidden aspect-[3/4] cursor-pointer group block flex-shrink-0 w-[70vw] snap-start"
              draggable={false}
            >
              <CardContent cat={cat} />
            </a>
          ) : (
            <Link
              key={cat.id}
              href={cat.href}
              className="relative rounded-2xl overflow-hidden aspect-[3/4] cursor-pointer group block flex-shrink-0 w-[70vw] snap-start"
              draggable={false}
            >
              <CardContent cat={cat} />
            </Link>
          ),
        )}
      </div>

      {/* Desktop: 4-column grid */}
      <div className="hidden md:grid md:grid-cols-4 gap-4">
        {CATEGORIES.map((cat) =>
          cat.external ? (
            <a
              key={cat.id}
              href={cat.href}
              target="_blank"
              rel="noopener noreferrer"
              className="relative rounded-2xl overflow-hidden aspect-[4/5] cursor-pointer group block"
            >
              <CardContent cat={cat} />
            </a>
          ) : (
            <Link
              key={cat.id}
              href={cat.href}
              className="relative rounded-2xl overflow-hidden aspect-[4/5] cursor-pointer group block"
            >
              <CardContent cat={cat} />
            </Link>
          ),
        )}
      </div>
    </section>
  )
}
