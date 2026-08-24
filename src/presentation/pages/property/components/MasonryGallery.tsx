'use client'

// Renomeado pra não sombrear o `new Image()` do DOM usado no cálculo do masonry.
import NextImage from 'next/image'
import { useState, useEffect, useCallback, useRef } from 'react'
import { createPortal } from 'react-dom'
import {
  Dismiss24Regular,
  ChevronLeft24Regular,
  ChevronRight24Regular,
  ZoomIn20Regular,
  ZoomOut20Regular,
} from '@fluentui/react-icons'

/* ── Lightbox Component ── */
interface LightboxProps {
  images: string[]
  initialIndex: number
  title: string
  onClose: () => void
}

const Lightbox = ({ images, initialIndex, title, onClose }: LightboxProps) => {
  const [index, setIndex] = useState(initialIndex)
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [dragging, setDragging] = useState(false)
  const dragStart = useRef({ x: 0, y: 0 })
  const panStart = useRef({ x: 0, y: 0 })

  const goNext = useCallback(() => {
    setIndex((prev) => (prev + 1) % images.length)
    setZoom(1)
    setPan({ x: 0, y: 0 })
  }, [images.length])

  const goPrev = useCallback(() => {
    setIndex((prev) => (prev - 1 + images.length) % images.length)
    setZoom(1)
    setPan({ x: 0, y: 0 })
  }, [images.length])

  const toggleZoom = useCallback(() => {
    if (zoom > 1) {
      setZoom(1)
      setPan({ x: 0, y: 0 })
    } else {
      setZoom(2)
    }
  }, [zoom])

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') goNext()
      if (e.key === 'ArrowLeft') goPrev()
      if (e.key === '+' || e.key === '=') setZoom((z) => Math.min(z + 0.5, 4))
      if (e.key === '-') {
        setZoom((z) => {
          const newZ = Math.max(z - 0.5, 1)
          if (newZ === 1) setPan({ x: 0, y: 0 })
          return newZ
        })
      }
    }
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleKey)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', handleKey)
    }
  }, [onClose, goNext, goPrev])

  const handlePointerDown = (e: React.PointerEvent) => {
    if (zoom <= 1) return
    setDragging(true)
    dragStart.current = { x: e.clientX, y: e.clientY }
    panStart.current = { ...pan }
    ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
  }

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragging) return
    setPan({
      x: panStart.current.x + (e.clientX - dragStart.current.x),
      y: panStart.current.y + (e.clientY - dragStart.current.y),
    })
  }

  const handlePointerUp = () => setDragging(false)

  return createPortal(
    <div className="fixed inset-0 z-[100] bg-black/95 flex flex-col">
      {/* Top bar */}
      <div className="flex items-center justify-between px-6 py-4 text-white">
        <span className="font-manrope text-sm font-medium">
          {index + 1} / {images.length}
        </span>
        <span className="font-manrope text-sm text-white/70 truncate max-w-[50%]">
          {title}
        </span>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setZoom((z) => Math.min(z + 0.5, 4))
            }}
            className="flex items-center justify-center size-9 rounded-lg hover:bg-white/10 transition-colors"
            aria-label="Zoom in"
          >
            <ZoomIn20Regular />
          </button>
          <button
            type="button"
            onClick={() => {
              setZoom((z) => {
                const newZ = Math.max(z - 0.5, 1)
                if (newZ === 1) setPan({ x: 0, y: 0 })
                return newZ
              })
            }}
            className="flex items-center justify-center size-9 rounded-lg hover:bg-white/10 transition-colors"
            aria-label="Zoom out"
          >
            <ZoomOut20Regular />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex items-center justify-center size-9 rounded-lg hover:bg-white/10 transition-colors"
            aria-label="Fechar"
          >
            <Dismiss24Regular />
          </button>
        </div>
      </div>

      {/* Image area */}
      <div
        className="flex-1 flex items-center justify-center relative overflow-hidden select-none"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onDoubleClick={toggleZoom}
        style={{ cursor: zoom > 1 ? (dragging ? 'grabbing' : 'grab') : 'zoom-in' }}
      >
        <img
          src={images[index]}
          alt={`${title} - ${index + 1}`}
          className="max-h-[80vh] max-w-[90vw] object-contain transition-transform duration-200"
          style={{
            transform: `scale(${zoom}) translate(${pan.x / zoom}px, ${pan.y / zoom}px)`,
          }}
          draggable={false}
        />

        {/* Prev/Next arrows */}
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              className="absolute left-4 top-1/2 -translate-y-1/2 flex items-center justify-center size-12 bg-white/10 backdrop-blur-sm rounded-full hover:bg-white/20 transition-colors text-white"
              aria-label="Anterior"
            >
              <ChevronLeft24Regular />
            </button>
            <button
              type="button"
              onClick={goNext}
              className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center justify-center size-12 bg-white/10 backdrop-blur-sm rounded-full hover:bg-white/20 transition-colors text-white"
              aria-label="Próxima"
            >
              <ChevronRight24Regular />
            </button>
          </>
        )}
      </div>

      {/* Thumbnail strip */}
      <div className="flex items-center justify-center gap-2 px-6 py-4 overflow-x-auto">
        {images.map((img, i) => (
          <button
            key={img + i}
            type="button"
            onClick={() => {
              setIndex(i)
              setZoom(1)
              setPan({ x: 0, y: 0 })
            }}
            className={`flex-shrink-0 size-14 rounded-lg overflow-hidden border-2 transition-colors ${
              i === index ? 'border-white' : 'border-transparent opacity-50 hover:opacity-80'
            }`}
          >
            {/* next/image, NÃO <img> cru: thumb de 56px baixava a foto ORIGINAL
                (até 2,7MB) — uma por foto do imóvel. Otimizada vira ~2KB. */}
            <NextImage
              src={img}
              alt=""
              width={64}
              height={64}
              className="w-full h-full object-cover"
            />
          </button>
        ))}
      </div>
    </div>,
    document.body
  )
}

/* ── Masonry Gallery ── */
interface MasonryGalleryProps {
  images: string[]
  title: string
  isOpen: boolean
  onClose: () => void
}

export const MasonryGallery = ({ images, title, isOpen, onClose }: MasonryGalleryProps) => {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)
  const [imageHeights, setImageHeights] = useState<Map<string, number>>(new Map())
  const scrollRef = useRef<HTMLDivElement>(null)

  // Load image dimensions for masonry
  useEffect(() => {
    if (!isOpen) return
    const map = new Map<string, number>()
    let loaded = 0
    images.forEach((url) => {
      const img = new Image()
      img.onload = () => {
        // Store aspect ratio (height / width) for masonry calculation
        map.set(url, img.naturalHeight / img.naturalWidth)
        loaded++
        if (loaded === images.length) setImageHeights(new Map(map))
      }
      img.onerror = () => {
        map.set(url, 0.75) // Default 4:3 aspect
        loaded++
        if (loaded === images.length) setImageHeights(new Map(map))
      }
      img.src = url
    })
  }, [images, isOpen])

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [isOpen])

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && lightboxIndex === null) onClose()
    }
    if (isOpen) window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [isOpen, onClose, lightboxIndex])

  if (!isOpen) return null

  // Distribute images into columns for masonry effect
  const columnCount = typeof window !== 'undefined'
    ? window.innerWidth >= 1024 ? 4 : window.innerWidth >= 768 ? 3 : 2
    : 3

  const columns: { url: string; globalIndex: number }[][] = Array.from(
    { length: columnCount },
    () => []
  )
  const columnHeights = new Array(columnCount).fill(0)

  images.forEach((url, i) => {
    // Find shortest column
    const minHeight = Math.min(...columnHeights)
    const colIdx = columnHeights.indexOf(minHeight)
    columns[colIdx].push({ url, globalIndex: i })
    columnHeights[colIdx] += imageHeights.get(url) || 0.75
  })

  return createPortal(
    <div className="fixed inset-0 z-[80] bg-white flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-[#f2f2f2] bg-white sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <h3 className="font-manrope text-lg font-bold text-[#1a1a1a]">
            Fotos do imóvel
          </h3>
          <span className="font-manrope text-sm text-[#808080]">
            {images.length} fotos
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex items-center justify-center size-10 rounded-lg hover:bg-[#f2f2f2] transition-colors"
          aria-label="Fechar galeria"
        >
          <Dismiss24Regular className="text-[#595959]" />
        </button>
      </div>

      {/* Masonry grid */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 lg:p-8">
        <div className="max-w-[1440px] mx-auto">
          <div className="flex gap-3 lg:gap-4">
            {columns.map((col, colIdx) => (
              <div key={colIdx} className="flex-1 flex flex-col gap-3 lg:gap-4">
                {col.map(({ url, globalIndex }) => (
                  <button
                    key={url + globalIndex}
                    type="button"
                    onClick={() => setLightboxIndex(globalIndex)}
                    className="w-full rounded-xl overflow-hidden group"
                  >
                    <img
                      src={url}
                      alt={`${title} - foto ${globalIndex + 1}`}
                      className="w-full h-auto object-cover group-hover:scale-[1.02] transition-transform duration-300"
                      loading="lazy"
                    />
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Lightbox */}
      {lightboxIndex !== null && (
        <Lightbox
          images={images}
          initialIndex={lightboxIndex}
          title={title}
          onClose={() => setLightboxIndex(null)}
        />
      )}
    </div>,
    document.body
  )
}
