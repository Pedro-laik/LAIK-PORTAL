'use client'

import { PropertyImagePlaceholder } from '@/presentation/components/PropertyImage'
import { BookingGate } from './BookingGate'
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

interface PhotoGalleryProps {
  images: string[]
  title: string
  address?: string
  neighborhood?: string
  city?: string
  state?: string
  latitude?: number
  longitude?: number
  presentationUrl?: string
}

// 'floorplan' saiu em 05/08/2026 (pedido Abyara): a pastilha "Planta" nunca leu
// nada do banco — era `available: false` fixo, herdado do template. As plantas que
// EXISTEM (ABY-SITE, nível empreendimento) vivem em `TypologiesSection`.
type TabKey = 'gallery' | 'video' | 'map'

/** "1 Foto" / "12 Fotos" — o rótulo era sempre plural e saía "1 Fotos". */
function rotuloFotos(n: number): string {
  return `${n} ${n === 1 ? 'Foto' : 'Fotos'}`
}

/** Máximo de bolinhas no indicador do mobile (mais que isso não cabe na tela). */
const MAX_DOTS = 7

/**
 * Índices das bolinhas a desenhar: uma janela de até MAX_DOTS em torno da foto
 * atual. Com 29 fotos, mostra 7 e vai deslizando conforme rola — em vez de
 * desenhar 29 e vazar pros lados.
 */
function janelaDeDots(atual: number, total: number): number[] {
  const n = Math.min(MAX_DOTS, total)
  let inicio = atual - Math.floor(n / 2)
  if (inicio < 0) inicio = 0
  if (inicio + n > total) inicio = total - n
  return Array.from({ length: n }, (_, i) => inicio + i)
}

/* ── SVG Icons (matching the original Kenlo design) ── */
const PhotosIcon = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 18 18"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M14.75 0C16.5449 0 18 1.45507 18 3.25V14.75C18 16.5449 16.5449 18 14.75 18H3.25C1.45507 18 0 16.5449 0 14.75V3.25C0 1.45507 1.45507 0 3.25 0H14.75ZM15.3305 16.4014L9.52467 10.7148C9.25962 10.4553 8.85013 10.4316 8.55879 10.644L8.4752 10.7148L2.66845 16.4011C2.8504 16.4651 3.04613 16.5 3.25 16.5H14.75C14.9535 16.5 15.1489 16.4653 15.3305 16.4014ZM14.75 1.5H3.25C2.2835 1.5 1.5 2.2835 1.5 3.25V14.75C1.5 14.9584 1.53643 15.1583 1.60326 15.3437L7.42578 9.64299C8.25887 8.82729 9.56746 8.7885 10.4458 9.52658L10.5742 9.64312L16.3964 15.3447C16.4634 15.159 16.5 14.9588 16.5 14.75V3.25C16.5 2.2835 15.7165 1.5 14.75 1.5ZM12.2521 3.5C13.4959 3.5 14.5042 4.50831 14.5042 5.75212C14.5042 6.99592 13.4959 8.00423 12.2521 8.00423C11.0083 8.00423 10 6.99592 10 5.75212C10 4.50831 11.0083 3.5 12.2521 3.5ZM12.2521 5C11.8367 5 11.5 5.33673 11.5 5.75212C11.5 6.1675 11.8367 6.50423 12.2521 6.50423C12.6675 6.50423 13.0042 6.1675 13.0042 5.75212C13.0042 5.33673 12.6675 5 12.2521 5Z"
      fill="currentColor"
    />
  </svg>
)

const VideoIcon = () => (
  <svg
    width="20"
    height="16"
    viewBox="0 0 21 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M12.0833 0.5C13.8782 0.5 15.3333 1.95507 15.3333 3.75V3.923L19.1973 1.605C19.6971 1.30486 20.3333 1.66493 20.3333 2.248V13.75C20.3333 14.333 19.6973 14.6931 19.1974 14.3931L15.3333 12.075V12.25C15.3333 14.0449 13.8782 15.5 12.0833 15.5H3.58331C1.78839 15.5 0.333313 14.0449 0.333313 12.25V3.75C0.333313 1.95507 1.78839 0.5 3.58331 0.5H12.0833ZM12.0833 2H3.58331C2.61681 2 1.83331 2.7835 1.83331 3.75V12.25C1.83331 13.2165 2.61681 14 3.58331 14H12.0833C13.0498 14 13.8333 13.2165 13.8333 12.25V3.75C13.8333 2.7835 13.0498 2 12.0833 2ZM18.8333 3.5731L15.3333 5.6745V10.3254L18.8333 12.4254V3.5731Z"
      fill="currentColor"
    />
  </svg>
)

const MapIcon = () => (
  <svg
    width="16"
    height="14"
    viewBox="0 0 16 14"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M15.7309 0.0565121C15.8963 0.142611 16 0.313564 16 0.500001V10.5C16 10.6756 15.9079 10.8384 15.7572 10.9287L10.7572 13.9287C10.604 14.0207 10.4134 14.0239 10.2572 13.9371L5.74616 11.431C5.58395 11.3354 5.41042 11.3367 5.25749 11.4286L5.24282 11.4371L0.742821 13.9371C0.587956 14.0231 0.399125 14.0208 0.246436 13.9309C0.0937472 13.8411 0 13.6772 0 13.5V4C0 3.83684 0.0796055 3.68395 0.213269 3.59039L5.21327 0.0903855C5.38543 -0.0301265 5.61457 -0.0301265 5.78673 0.0903855L10.5 3.38967L15.2133 0.0903855C15.366 -0.0165295 15.5655 -0.0295868 15.7309 0.0565121ZM1 4.26033V12.6502L4.75049 10.5666C4.83139 10.5187 4.91486 10.4792 5 10.448V1.46033L1 4.26033ZM6.24782 10.5657L10.0036 12.6523L10.0001 4.26041L6 1.46033V10.4491C6.08477 10.4801 6.16769 10.519 6.24782 10.5657ZM11.0036 12.6147L15 10.2169V1.46033L11.0001 4.26025L11.0036 12.6147Z"
      fill="currentColor"
    />
  </svg>
)

const ChevronSvg = ({ flipped }: { flipped?: boolean }) => (
  <svg
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    style={flipped ? { transform: 'rotate(180deg)' } : undefined}
  >
    <path
      d="M8.46967 4.21967C8.17678 4.51256 8.17678 4.98744 8.46967 5.28033L15.1893 12L8.46967 18.7197C8.17678 19.0126 8.17678 19.4874 8.46967 19.7803C8.76256 20.0732 9.23744 20.0732 9.53033 19.7803L16.7803 12.5303C17.0732 12.2374 17.0732 11.7626 16.7803 11.4697L9.53033 4.21967C9.23744 3.92678 8.76256 3.92678 8.46967 4.21967Z"
      fill="currentColor"
    />
  </svg>
)

/* ── Tab Button (used in overlay header) ── */
const TabButton = ({
  icon,
  label,
  active,
  onClick,
}: {
  icon: React.ReactNode
  label: string
  active: boolean
  onClick: () => void
}) => (
  <button
    type="button"
    onClick={onClick}
    className="flex items-center font-medium font-manrope transition-all cursor-pointer"
    style={{
      gap: '0.5rem',
      borderRadius: '2rem',
      backgroundColor: active ? '#298ee6' : '#F1F2F6',
      border: `1px solid ${active ? '#298ee6' : '#F1F2F6'}`,
      fontWeight: 700,
      color: active ? '#fff' : '#ABAEB4',
      padding: '0.5rem 1rem',
      fontSize: '0.875rem',
      lineHeight: '1.25rem',
    }}
  >
    <span style={{ color: active ? '#fff' : '#ABAEB4' }}>{icon}</span>
    {label}
  </button>
)

/* ── Real Google Maps view (single property) ── */
const PropertyDetailMapView = ({
  address,
  neighborhood,
  city,
  state: st,
  latitude,
  longitude,
}: {
  address?: string
  neighborhood?: string
  city?: string
  state?: string
  latitude?: number
  longitude?: number
}) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const mapRef = useRef<google.maps.Map | null>(null)
  const markerRef = useRef<google.maps.Marker | null>(null)

  const fullAddress = [address, neighborhood, city, st ? `${city ? '' : ''}${st}` : '']
    .filter(Boolean)
    .join(', ')
    .replace(', ,', ',')

  useEffect(() => {
    let cancelled = false

    const init = async () => {
      try {
        // 1. Busca a key em runtime
        const keyRes = await fetch('/api/maps-key')
        const { key } = await keyRes.json() as { key: string }
        if (!key || cancelled) { setStatus('error'); return }

        // 2. Resolve coordenadas
        let lat = latitude
        let lng = longitude

        if (!lat || !lng) {
          const addr = [address, neighborhood, city].filter(Boolean).join(', ')
          if (addr) {
            const geo = await fetch('/api/geocode', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ items: [{ id: 'prop', address: addr }] }),
            })
            const { coords } = await geo.json() as { coords: Record<string, { lat: number; lng: number }> }
            if (coords?.prop) { lat = coords.prop.lat; lng = coords.prop.lng }
          }
        }

        if (cancelled) return

        const center = lat && lng ? { lat, lng } : { lat: -23.55, lng: -46.63 }

        // 3. Carrega Maps JS
        const { setOptions, importLibrary } = await import('@googlemaps/js-api-loader')
        setOptions({ key, v: 'weekly', language: 'pt-BR', region: 'BR' })
        const { Map } = await importLibrary('maps') as google.maps.MapsLibrary
        const { Marker } = await importLibrary('marker') as google.maps.MarkerLibrary

        if (cancelled || !containerRef.current) return

        const map = new Map(containerRef.current, {
          center,
          zoom: 15,
          disableDefaultUI: false,
          zoomControl: true,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
        })
        mapRef.current = map

        const marker = new Marker({ map, position: center, title: address })
        markerRef.current = marker

        setStatus('ready')
      } catch {
        if (!cancelled) setStatus('error')
      }
    }

    init()
    return () => {
      cancelled = true
      markerRef.current?.setMap(null)
      markerRef.current = null
      mapRef.current = null
    }
  }, [latitude, longitude, address, neighborhood, city])

  return (
    <div className="flex-1 flex flex-col relative" style={{ minHeight: '500px' }}>
      {/* Mapa real */}
      <div ref={containerRef} className="absolute inset-0" />

      {/* Loading overlay */}
      {status === 'loading' && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#f7f7f7] z-10">
          <span className="font-manrope text-sm text-[#808080]">Carregando mapa…</span>
        </div>
      )}

      {/* Error fallback */}
      {status === 'error' && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#f7f7f7] z-10">
          <span className="font-manrope text-sm text-[#808080]">Mapa indisponível</span>
        </div>
      )}

      {/* Address card overlay at bottom */}
      {fullAddress && status === 'ready' && (
        <div className="absolute bottom-6 left-6 right-6 z-20 pointer-events-none">
          <div className="bg-white rounded-2xl shadow-lg p-4 flex items-center gap-4">
            <div className="flex-shrink-0 w-10 h-10 rounded-full bg-[#f2f2f2] flex items-center justify-center">
              <svg className="text-[#1a1a1a]" width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path d="M13 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm-1 0a2 2 0 1 0-4 0 2 2 0 0 0 4 0Zm2.95 4.96a7 7 0 1 0-9.9 0l1.52 1.5 2.04 1.98.14.12a2 2 0 0 0 2.64-.12l2.43-2.37 1.13-1.12Zm-9.2-9.2a6 6 0 0 1 8.67 8.3l-.18.19-1.32 1.3-2.23 2.17-.09.08a1 1 0 0 1-1.2 0l-.1-.08-2.97-2.9-.58-.57-.17-.18a6 6 0 0 1 .17-8.31Z" fill="currentColor" />
              </svg>
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-manrope text-[10px] font-medium text-[#808080] uppercase tracking-wider mb-0.5">Localização</p>
              <p className="font-manrope text-sm font-semibold text-[#1a1a1a] truncate">{fullAddress}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/* ── Fullscreen View ── */
const FullscreenView = ({
  images,
  title,
  initialIndex,
  onClose,
}: {
  images: string[]
  title: string
  initialIndex: number
  onClose: () => void
}) => {
  const [current, setCurrent] = useState(initialIndex)
  const total = images.length

  const goNext = useCallback(() => setCurrent((p) => (p + 1) % total), [total])
  const goPrev = useCallback(
    () => setCurrent((p) => (p - 1 + total) % total),
    [total],
  )

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') goNext()
      if (e.key === 'ArrowLeft') goPrev()
    }
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleKey)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', handleKey)
    }
  }, [onClose, goNext, goPrev])

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex flex-col"
      style={{ backgroundColor: 'rgba(0,0,0,0.95)' }}
    >
      {/* Close button */}
      <button
        type="button"
        onClick={onClose}
        className="absolute top-5 right-5 z-10 cursor-pointer"
        aria-label="Fechar"
      >
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none">
          <line
            x1="18"
            y1="6"
            x2="6"
            y2="18"
            stroke="white"
            strokeWidth="1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <line
            x1="6"
            y1="6"
            x2="18"
            y2="18"
            stroke="white"
            strokeWidth="1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {/* Image area */}
      <div
        className="flex-1 flex items-center justify-center relative overflow-hidden"
        style={{ padding: '70px 0' }}
      >
        <img
          src={images[current]}
          alt={`${title} - ${current + 1}`}
          className="max-w-[90%] max-h-full object-contain"
        />

        {/* Nav arrows */}
        {total > 1 && (
          <>
            <div
              className="absolute left-0 top-0 w-[100px] h-full z-[2] cursor-pointer flex items-center justify-center"
              onClick={goPrev}
            >
              <svg width="27" height="50" viewBox="0 0 27 50" fill="none">
                <path
                  d="M25 48L2 25L25 2"
                  stroke="white"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <div
              className="absolute right-0 top-0 w-[100px] h-full z-[2] cursor-pointer flex items-center justify-center"
              onClick={goNext}
            >
              <svg width="27" height="50" viewBox="0 0 27 50" fill="none">
                <path
                  d="M2 2L25 25L2 48"
                  stroke="white"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </>
        )}
      </div>

      {/* Thumbnails */}
      <div className="flex justify-center gap-2.5 pb-4 overflow-x-auto px-4">
        {images.map((img, i) => (
          <button
            key={`thumb-${img}`}
            type="button"
            onClick={() => setCurrent(i)}
            className="flex-shrink-0 w-[150px] h-[100px] bg-cover bg-center transition-all"
            style={{
              backgroundImage: `url(${img})`,
              borderBottom:
                current === i ? '10px solid #298ee6' : '0px solid transparent',
              opacity: current === i ? 1 : 0.6,
            }}
          />
        ))}
      </div>
    </div>,
    document.body,
  )
}

/* ── Gallery Overlay (all tabs: Fotos, Planta, Vídeos, Mapa) ── */
const GalleryOverlay = ({
  images,
  title,
  initialTab,
  address,
  neighborhood,
  city,
  state: st,
  latitude,
  longitude,
  onClose,
  onOpenFullscreen,
}: {
  images: string[]
  title: string
  initialTab: TabKey
  address?: string
  neighborhood?: string
  city?: string
  state?: string
  latitude?: number
  longitude?: number
  onClose: () => void
  onOpenFullscreen: (index: number) => void
}) => {
  const [activeTab, setActiveTab] = useState<TabKey>(initialTab)
  const [aspectRatios, setAspectRatios] = useState<number[]>(() =>
    images.map(() => 1.33),
  )

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    images.forEach((url, index) => {
      const img = new window.Image()
      img.onload = () => {
        setAspectRatios((prev) => {
          const next = [...prev]
          next[index] = img.naturalWidth / img.naturalHeight
          return next
        })
      }
      img.src = url
    })
    return () => {
      document.body.style.overflow = ''
    }
  }, [images])

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose])

  // Masonry distribution (3 cols desktop, 2 mobile)
  const colCount =
    typeof window !== 'undefined' && window.innerWidth < 768 ? 2 : 3
  const columns: { url: string; globalIdx: number; ratio: number }[][] =
    Array.from({ length: colCount }, () => [])
  const colHeights = new Array(colCount).fill(0)

  images.forEach((url, i) => {
    const minH = Math.min(...colHeights)
    const col = colHeights.indexOf(minH)
    columns[col].push({ url, globalIdx: i, ratio: aspectRatios[i] })
    colHeights[col] += 1 / aspectRatios[i]
  })

  const tabs: { key: TabKey; icon: React.ReactNode; label: string }[] = [
    { key: 'gallery', icon: <PhotosIcon />, label: rotuloFotos(images.length) },
    { key: 'video', icon: <VideoIcon />, label: 'Vídeos' },
    { key: 'map', icon: <MapIcon />, label: 'Mapa' },
  ]

  return createPortal(
    <div className="fixed inset-0 z-[9998] bg-white flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-6 lg:px-8 py-4 border-b border-[#f2f2f2]">
        <h2 className="font-manrope text-xl font-bold text-[#1a1a1a] truncate mr-4">
          {title}
        </h2>
        <div className="flex items-center gap-3 flex-shrink-0">
          {/* Agendar visita button — fecha o overlay e leva o usuário de volta ao card de agendamento na página */}
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-2 font-manrope text-sm font-bold text-white rounded-full cursor-pointer transition-colors hover:opacity-90"
            style={{ backgroundColor: '#298ee6', padding: '0.5rem 1.25rem' }}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 20 20"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M13 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm-1 0a2 2 0 1 0-4 0 2 2 0 0 0 4 0Zm2.95 4.96a7 7 0 1 0-9.9 0l1.52 1.5 2.04 1.98.14.12a2 2 0 0 0 2.64-.12l2.43-2.37 1.13-1.12Zm-9.2-9.2a6 6 0 0 1 8.67 8.3l-.18.19-1.32 1.3-2.23 2.17-.09.08a1 1 0 0 1-1.2 0l-.1-.08-2.97-2.9-.58-.57-.17-.18a6 6 0 0 1 .17-8.31Z"
                fill="white"
              />
            </svg>
            Agendar visita
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex items-center justify-center size-10 rounded-full text-[#595959] hover:bg-[#f2f2f2] transition-colors cursor-pointer"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <line
                x1="18"
                y1="6"
                x2="6"
                y2="18"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <line
                x1="6"
                y1="6"
                x2="18"
                y2="18"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </div>

      {/* Tab bar */}
      <div className="flex items-center gap-2 lg:gap-3 px-6 lg:px-8 py-3 border-b border-[#f2f2f2]">
        {tabs.map((tab) => (
          <TabButton
            key={tab.key}
            icon={tab.icon}
            label={tab.label}
            active={activeTab === tab.key}
            onClick={() => setActiveTab(tab.key)}
          />
        ))}
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-y-auto">
        {/* Photos tab — masonry grid */}
        {activeTab === 'gallery' && (
          <div className="p-4 lg:p-8">
            <div className="max-w-[1200px] mx-auto flex gap-3">
              {columns.map((col, ci) => {
                const columnKey = [
                  'gallery-column-left',
                  'gallery-column-center',
                  'gallery-column-right',
                ][ci]
                return (
                  <div key={columnKey} className="flex-1 flex flex-col gap-3">
                    {col.map(({ url, globalIdx, ratio }) => (
                      <button
                        key={url}
                        type="button"
                        onClick={() => onOpenFullscreen(globalIdx)}
                        className="w-full overflow-hidden rounded-xl cursor-pointer"
                        style={{ aspectRatio: `${ratio}` }}
                      >
                        <img
                          src={url}
                          alt={`${title} - ${globalIdx + 1}`}
                          className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-300"
                        />
                      </button>
                    ))}
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Videos tab */}
        {activeTab === 'video' && (
          <div className="flex-1 flex items-center justify-center p-8 min-h-[400px]">
            <div className="flex flex-col items-center gap-4 text-center">
              <div className="w-20 h-20 rounded-full bg-[#f2f2f2] flex items-center justify-center">
                <VideoIcon />
              </div>
              <div>
                <h3 className="font-manrope text-lg font-bold text-[#1a1a1a] mb-1">
                  Vídeos do imóvel
                </h3>
                <p className="font-manrope text-sm text-[#808080] max-w-[320px]">
                  Nenhum vídeo ou tour virtual disponível para este imóvel.
                  Entre em contato para agendar uma visita presencial.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Map tab */}
        {activeTab === 'map' && (
          <PropertyDetailMapView
            address={address}
            neighborhood={neighborhood}
            city={city}
            state={st}
            latitude={latitude}
            longitude={longitude}
          />
        )}
      </div>
    </div>,
    document.body,
  )
}

/* ── Main Gallery Component ── */
export const PhotoGallery = ({
  images,
  title,
  address,
  neighborhood,
  city,
  state: st,
  latitude,
  longitude,
  presentationUrl,
}: PhotoGalleryProps) => {
  const hasImages = images.length > 0
  const displayImages = images
  const totalImages = displayImages.length
  const scrollRef = useRef<HTMLDivElement>(null)
  const mobileScrollRef = useRef<HTMLDivElement>(null)
  const [aspectRatios, setAspectRatios] = useState<number[]>(() =>
    displayImages.map(() => 1.33),
  )
  const [scrollPos, setScrollPos] = useState<'start' | 'middle' | 'end'>(
    'start',
  )
  const [showNav, setShowNav] = useState(false)
  const [fullscreenIdx, setFullscreenIdx] = useState<number | null>(null)
  const [overlayTab, setOverlayTab] = useState<TabKey | null>(null)
  const [mobileCurrentIdx, setMobileCurrentIdx] = useState(0)

  // Load aspect ratios on image load (same pattern as original)
  const onImageLoad = useCallback(
    (index: number, ev: React.SyntheticEvent<HTMLImageElement>) => {
      const img = ev.currentTarget
      const ratio = img.naturalWidth / img.naturalHeight
      setAspectRatios((prev) => {
        const next = [...prev]
        next[index] = ratio
        return next
      })
      // Recheck if nav buttons needed
      setTimeout(() => checkResize(), 25)
    },
    [],
  )

  // Check if scrollable (show nav buttons)
  const checkResize = useCallback(() => {
    const el = scrollRef.current
    if (!el) return
    setShowNav(el.scrollWidth > el.clientWidth)
  }, [])

  // Scroll position tracking
  const updateScrollPos = useCallback(() => {
    const el = scrollRef.current
    if (!el) return
    if (el.scrollLeft === 0) setScrollPos('start')
    else if (el.scrollWidth - el.clientWidth <= el.scrollLeft + 1)
      setScrollPos('end')
    else setScrollPos('middle')
  }, [])

  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    el.addEventListener('scroll', updateScrollPos, { passive: true })
    const observer = new ResizeObserver(checkResize)
    observer.observe(el)
    checkResize()
    return () => {
      el.removeEventListener('scroll', updateScrollPos)
      observer.disconnect()
    }
  }, [updateScrollPos, checkResize])

  const scroll = useCallback((direction: 'left' | 'right') => {
    const el = scrollRef.current
    if (!el) return
    el.scrollBy({ left: direction === 'left' ? -400 : 400, behavior: 'smooth' })
  }, [])

  // Keyboard navigation
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (fullscreenIdx !== null || overlayTab !== null) return
      if (e.key === 'ArrowRight') scroll('right')
      if (e.key === 'ArrowLeft') scroll('left')
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [scroll, fullscreenIdx, overlayTab])

  // Mobile carousel: track current image index from scroll position
  useEffect(() => {
    const el = mobileScrollRef.current
    if (!el) return
    const onScroll = () => {
      const idx = Math.round(el.scrollLeft / el.clientWidth)
      setMobileCurrentIdx(Math.max(0, Math.min(idx, totalImages - 1)))
    }
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => el.removeEventListener('scroll', onScroll)
  }, [totalImages])

  if (!hasImages) {
    return (
      <>
        <div className="relative w-full h-[280px] sm:h-[400px] select-none overflow-hidden sm:rounded-xl">
          <PropertyImagePlaceholder title={title} className="h-full w-full" />
          <div className="absolute bottom-4 left-4 right-4 z-10 flex flex-wrap gap-2">
            {presentationUrl && (
              <BookingGate
                url={presentationUrl}
                empreendimento={title}
                className="inline-flex items-center rounded-full bg-[#298ee6] px-4 py-2 font-manrope text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#1f7ad4]"
              >
                Ver apresentação
              </BookingGate>
            )}
            <button
              type="button"
              onClick={() => setOverlayTab('map')}
              className="inline-flex items-center rounded-full border border-[#d8d8d8] bg-white px-4 py-2 font-manrope text-sm font-bold text-[#1a1a1a] shadow-sm transition-colors hover:border-[#298ee6] hover:text-[#298ee6]"
            >
              Mapa
            </button>
          </div>
        </div>

        {overlayTab !== null && (
          <GalleryOverlay
            images={[]}
            title={title}
            initialTab={overlayTab}
            address={address}
            neighborhood={neighborhood}
            city={city}
            state={st}
            latitude={latitude}
            longitude={longitude}
            onClose={() => setOverlayTab(null)}
            onOpenFullscreen={() => setOverlayTab(null)}
          />
        )}
      </>
    )
  }

  return (
    <>
      <div className="relative w-full select-none">
        {/* ══ Mobile carousel: single-image swipe ══ */}
        <div
          ref={mobileScrollRef}
          data-mobile-gallery
          className="sm:hidden grid overflow-x-auto snap-x snap-mandatory overflow-y-hidden"
          style={{
            gridAutoFlow: 'column',
            gridAutoColumns: '100%',
            height: '280px',
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
            WebkitOverflowScrolling: 'touch',
          }}
        >
          <style>
            {'[data-mobile-gallery]::-webkit-scrollbar{display:none}'}
          </style>
          {displayImages.map((url, index) => (
            <div
              key={`mobile-${url}`}
              className="snap-start"
              style={{ height: '280px' }}
              onClick={() => setFullscreenIdx(index)}
            >
              <img
                src={url}
                alt={`${title} - foto ${index + 1}`}
                className="w-full h-full object-cover cursor-pointer"
                draggable={false}
              />
            </div>
          ))}
        </div>

        {/* Mobile: indicador de posição.
            Antes desenhava UMA bolinha POR FOTO — com 29 fotos (comum no
            catálogo da Kenlo) a fileira passava da largura da tela e vazava pros
            lados ("bolinhas de contagem estão deslocadas", Ygor 09/08/2026).
            Agora mostra no máximo MAX_DOTS bolinhas, deslizando junto com a foto
            atual, mais um contador "3/29" que diz a posição exata. */}
        {totalImages > 1 && (
          <div className="sm:hidden absolute bottom-14 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 max-w-[70vw]">
            {janelaDeDots(mobileCurrentIdx, totalImages).map((i) => (
              <span
                key={`dot-${displayImages[i]}`}
                className="block rounded-full transition-all flex-shrink-0"
                style={{
                  width: i === mobileCurrentIdx ? 20 : 6,
                  height: 6,
                  backgroundColor:
                    i === mobileCurrentIdx ? '#fff' : 'rgba(255,255,255,0.5)',
                }}
              />
            ))}
            {totalImages > MAX_DOTS && (
              <span className="ml-1 rounded-full bg-black/45 px-2 py-0.5 font-manrope text-[11px] font-medium leading-none text-white">
                {mobileCurrentIdx + 1}/{totalImages}
              </span>
            )}
          </div>
        )}

        {/* ══ Desktop gallery: flex-col-wrap horizontal scroll ══ */}
        <div
          ref={scrollRef}
          className="hidden sm:flex flex-col flex-wrap overflow-x-auto overflow-y-hidden h-[400px]"
          style={{
            gap: '1rem',
            alignContent: 'flex-start',
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
          }}
        >
          {displayImages.map((url, index) => (
            <picture
              key={`desktop-${url}`}
              className="h-full cursor-pointer overflow-hidden relative"
              style={{
                aspectRatio: `${aspectRatios[index]}`,
                minHeight: '360px',
                borderRadius: '0.75rem',
              }}
              onClick={() => setFullscreenIdx(index)}
            >
              <div
                className="w-full h-full overflow-hidden"
                style={{ borderRadius: '0.75rem' }}
              >
                <img
                  src={url}
                  alt={`${title} - foto ${index + 1}`}
                  className="w-full h-full object-cover"
                  width={533}
                  height={400}
                  onLoad={(ev) => onImageLoad(index, ev)}
                />
              </div>
            </picture>
          ))}
        </div>

        {/* Desktop nav buttons */}
        {showNav && (
          <div
            className="absolute hidden sm:flex items-center z-10"
            style={{ bottom: '1.5rem', right: '1.5rem', gap: '1rem' }}
          >
            <button
              type="button"
              onClick={() => scroll('left')}
              disabled={scrollPos === 'start'}
              className="gallery-light-control flex items-center justify-center rounded-full border transition-colors disabled:opacity-40 hover:border-[#298ee6]"
              style={{
                width: '3rem',
                height: '3rem',
                backgroundColor: '#fff',
                borderColor: '#D8D8D8',
              }}
              aria-label="Fotos anteriores"
            >
              <ChevronSvg flipped />
            </button>
            <button
              type="button"
              onClick={() => scroll('right')}
              disabled={scrollPos === 'end'}
              className="gallery-light-control flex items-center justify-center rounded-full border transition-colors disabled:opacity-40 hover:border-[#298ee6]"
              style={{
                width: '3rem',
                height: '3rem',
                backgroundColor: '#fff',
                borderColor: '#D8D8D8',
              }}
              aria-label="Próximas fotos"
            >
              <ChevronSvg />
            </button>
          </div>
        )}

        {/* Tab pills — bottom-left of gallery */}
        <div className="absolute z-10 flex items-center bottom-4 sm:bottom-6 left-4 sm:left-12 gap-2 sm:gap-4">
          {[
            {
              key: 'gallery' as TabKey,
              icon: <PhotosIcon />,
              label: rotuloFotos(totalImages),
              mobileHide: false,
              available: totalImages > 0,
            },
            {
              key: 'video' as TabKey,
              icon: <VideoIcon />,
              label: 'Vídeos',
              mobileHide: true,
              // IProperty não traz vídeos — desabilitado ("em breve")
              available: false,
            },
            {
              key: 'map' as TabKey,
              icon: <MapIcon />,
              label: 'Mapa',
              mobileHide: false,
              available: true,
            },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              disabled={!tab.available}
              title={tab.available ? undefined : 'Em breve'}
              onClick={() => tab.available && setOverlayTab(tab.key)}
              className={`nav-tab-pill flex items-center font-medium font-manrope transition-all${tab.mobileHide ? ' hidden sm:flex' : ''}${tab.available ? ' cursor-pointer' : ' cursor-not-allowed'}`}
              style={{
                gap: '0.375rem',
                borderRadius: '2rem',
                backgroundColor: '#fff',
                border: '1px solid #D8D8D8',
                fontWeight: 500,
                color: tab.available ? '#1a1a1a' : '#ABAEB4',
                opacity: tab.available ? 1 : 0.7,
                padding: '0.4rem 0.75rem',
                fontSize: '0.8rem',
                lineHeight: '1.25rem',
              }}
              onMouseEnter={(e) => {
                if (tab.available) e.currentTarget.style.borderColor = '#298ee6'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = '#D8D8D8'
              }}
            >
              {tab.icon}
              {tab.label}
              {!tab.available && (
                <span className="ml-1 text-[0.65rem] font-semibold text-[#ABAEB4]">
                  em breve
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Gallery overlay (Fotos/Planta/Vídeos/Mapa) */}
      {overlayTab !== null && (
        <GalleryOverlay
          images={displayImages}
          title={title}
          initialTab={overlayTab}
          address={address}
          neighborhood={neighborhood}
          city={city}
          state={st}
          latitude={latitude}
          longitude={longitude}
          onClose={() => setOverlayTab(null)}
          onOpenFullscreen={(idx) => {
            setOverlayTab(null)
            setFullscreenIdx(idx)
          }}
        />
      )}

      {/* Fullscreen view (opened by clicking any photo) */}
      {fullscreenIdx !== null && (
        <FullscreenView
          images={displayImages}
          title={title}
          initialIndex={fullscreenIdx}
          onClose={() => setFullscreenIdx(null)}
        />
      )}
    </>
  )
}
