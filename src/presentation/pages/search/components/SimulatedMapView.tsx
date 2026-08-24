'use client'

import { useMemo, useState, useRef, useEffect } from 'react'
import {
  PersonWalking20Regular,
  Dismiss16Regular,
} from '@fluentui/react-icons'
import type { IProperty } from '@/domain/models'
import { useProfile } from '@/presentation/contexts/ProfileContext'

/* ── Category icon map ── */
const CATEGORY_ICONS: Record<string, string> = {
  'Endereco de trabalho': '🏢',
  'Centros de estudos': '🎓',
  'Academia e Cuidados': '🏋️',
  'Lazer e Cultura': '🌿',
}

/* ── Pin + location icon — exact paths from design reference ── */
const LocationPinPlusIcon = () => (
  <svg width="20" height="20" viewBox="17 11 22 25" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M24 22.75C24 22.3358 24.3358 22 24.75 22H27.25V19.7491C27.25 19.3349 27.5858 18.9991 28 18.9991C28.4142 18.9991 28.75 19.3349 28.75 19.7491V22H31.25C31.6642 22 32 22.3358 32 22.75C32 23.1642 31.6642 23.5 31.25 23.5H28.75V25.7491C28.75 26.1633 28.4142 26.4991 28 26.4991C27.5858 26.4991 27.25 26.1633 27.25 25.7491V23.5H24.75C24.3358 23.5 24 23.1642 24 22.75ZM21.8433 16.5679C25.2437 13.1675 30.7568 13.1675 34.1573 16.5679C37.5577 19.9683 37.5577 25.4815 34.1573 28.8819L32.9703 30.0558C32.0954 30.9144 30.9603 32.0184 29.5644 33.3679C28.6922 34.2113 27.3084 34.2112 26.4362 33.3677L22.9451 29.9718C22.5064 29.541 22.1391 29.1777 21.8433 28.8819C18.4429 25.4815 18.4429 19.9683 21.8433 16.5679ZM33.0966 17.6285C30.282 14.8139 25.7186 14.8139 22.9039 17.6285C20.0893 20.4432 20.0893 25.0066 22.9039 27.8212L24.391 29.2887C25.2099 30.0901 26.2394 31.0905 27.4791 32.2895C27.7698 32.5706 28.231 32.5707 28.5218 32.2896L31.9167 28.9881C32.3856 28.5278 32.779 28.1388 33.0966 27.8212C35.9112 25.0066 35.9112 20.4432 33.0966 17.6285Z"
      fill="currentColor"
    />
  </svg>
)

interface SimulatedMapViewProps {
  properties: IProperty[]
}

/* ── helpers ── */

/** Group nearby properties into clusters */
function clusterProperties(properties: IProperty[], thresholdPct = 8) {
  const withCoords = properties.filter((p) => p.latitude && p.longitude)
  if (withCoords.length === 0) return []

  const lats = withCoords.map((p) => p.latitude!)
  const lngs = withCoords.map((p) => p.longitude!)
  const minLat = Math.min(...lats)
  const maxLat = Math.max(...lats)
  const minLng = Math.min(...lngs)
  const maxLng = Math.max(...lngs)

  const latRange = maxLat - minLat || 0.01
  const lngRange = maxLng - minLng || 0.01

  // Convert lat/lng to percentage positions (with 10% padding)
  const toPos = (lat: number, lng: number) => ({
    x: 10 + ((lng - minLng) / lngRange) * 80,
    y: 10 + ((lat - minLat) / latRange) * 80,
  })

  type Cluster = { x: number; y: number; count: number; ids: string[] }
  const clusters: Cluster[] = []

  for (const prop of withCoords) {
    const pos = toPos(prop.latitude!, prop.longitude!)
    const existing = clusters.find(
      (c) =>
        Math.abs(c.x - pos.x) < thresholdPct &&
        Math.abs(c.y - pos.y) < thresholdPct
    )
    if (existing) {
      existing.count++
      existing.ids.push(prop.id)
      existing.x = (existing.x + pos.x) / 2
      existing.y = (existing.y + pos.y) / 2
    } else {
      clusters.push({ x: pos.x, y: pos.y, count: 1, ids: [prop.id] })
    }
  }

  return clusters
}

/* ── street data ── */

const STREETS: { label: string; x: number; y: number; angle: number }[] = [
  { label: 'Avenida Brasil', x: 18, y: 32, angle: -55 },
  { label: 'Av. Covabra', x: 42, y: 18, angle: -42 },
  { label: 'R. Maria Bandini Savoy', x: 25, y: 72, angle: 0 },
  { label: 'R. Oscar Freire', x: 62, y: 55, angle: -8 },
  { label: 'Av. Rebouças', x: 70, y: 28, angle: -70 },
  { label: 'R. dos Pinheiros', x: 50, y: 82, angle: -15 },
  { label: 'GUANABARA', x: 65, y: 70, angle: 0 },
]

/* ── component ── */

export const SimulatedMapView = ({ properties }: SimulatedMapViewProps) => {
  const clusters = useMemo(() => clusterProperties(properties), [properties])
  const { pointsOfInterest } = useProfile()
  const [showInteresses, setShowInteresses] = useState(false)
  const interessesRef = useRef<HTMLDivElement>(null)

  /* Close interesses panel on outside click */
  useEffect(() => {
    if (!showInteresses) return
    const handler = (e: MouseEvent) => {
      if (interessesRef.current && !interessesRef.current.contains(e.target as Node)) {
        setShowInteresses(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [showInteresses])

  return (
    <div className="relative w-full h-full rounded-2xl overflow-hidden select-none" style={{ backgroundColor: '#e8e4da' }}>
      {/* Road grid — major roads */}
      <div className="absolute inset-0 pointer-events-none">
        {/* Horizontal roads */}
        <div className="absolute left-0 right-0 h-[3px] bg-white/80" style={{ top: '25%' }} />
        <div className="absolute left-0 right-0 h-[3px] bg-white/80" style={{ top: '50%' }} />
        <div className="absolute left-0 right-0 h-[3px] bg-white/80" style={{ top: '75%' }} />
        <div className="absolute left-0 right-0 h-[2px] bg-white/50" style={{ top: '12%' }} />
        <div className="absolute left-0 right-0 h-[2px] bg-white/50" style={{ top: '37%' }} />
        <div className="absolute left-0 right-0 h-[2px] bg-white/50" style={{ top: '62%' }} />
        <div className="absolute left-0 right-0 h-[2px] bg-white/50" style={{ top: '87%' }} />

        {/* Vertical roads */}
        <div className="absolute top-0 bottom-0 w-[3px] bg-white/80" style={{ left: '20%' }} />
        <div className="absolute top-0 bottom-0 w-[3px] bg-white/80" style={{ left: '45%' }} />
        <div className="absolute top-0 bottom-0 w-[3px] bg-white/80" style={{ left: '70%' }} />
        <div className="absolute top-0 bottom-0 w-[2px] bg-white/50" style={{ left: '8%' }} />
        <div className="absolute top-0 bottom-0 w-[2px] bg-white/50" style={{ left: '33%' }} />
        <div className="absolute top-0 bottom-0 w-[2px] bg-white/50" style={{ left: '57%' }} />
        <div className="absolute top-0 bottom-0 w-[2px] bg-white/50" style={{ left: '83%' }} />

        {/* Diagonal avenue */}
        <div
          className="absolute w-[140%] h-[4px] bg-white/70 origin-top-left"
          style={{ top: '5%', left: '5%', transform: 'rotate(52deg)' }}
        />
        <div
          className="absolute w-[90%] h-[3px] bg-white/60 origin-top-left"
          style={{ top: '60%', left: '30%', transform: 'rotate(-25deg)' }}
        />
      </div>

      {/* City blocks — colored areas */}
      <div className="absolute inset-0 pointer-events-none">
        {/* Parks / green areas */}
        <div
          className="absolute rounded-xl"
          style={{
            left: '3%', top: '40%', width: '14%', height: '18%',
            backgroundColor: 'rgba(168, 210, 140, 0.35)',
          }}
        />
        <div
          className="absolute rounded-lg"
          style={{
            left: '72%', top: '8%', width: '18%', height: '14%',
            backgroundColor: 'rgba(168, 210, 140, 0.3)',
          }}
        />
        <div
          className="absolute rounded-lg"
          style={{
            left: '48%', top: '78%', width: '10%', height: '12%',
            backgroundColor: 'rgba(168, 210, 140, 0.25)',
          }}
        />

        {/* Building blocks — slightly darker tan */}
        <div
          className="absolute rounded-md"
          style={{
            left: '22%', top: '27%', width: '10%', height: '10%',
            backgroundColor: 'rgba(210, 200, 180, 0.6)',
          }}
        />
        <div
          className="absolute rounded-md"
          style={{
            left: '47%', top: '52%', width: '8%', height: '10%',
            backgroundColor: 'rgba(210, 200, 180, 0.6)',
          }}
        />
        <div
          className="absolute rounded-md"
          style={{
            left: '72%', top: '45%', width: '10%', height: '8%',
            backgroundColor: 'rgba(210, 200, 180, 0.5)',
          }}
        />
        <div
          className="absolute rounded-md"
          style={{
            left: '10%', top: '70%', width: '8%', height: '12%',
            backgroundColor: 'rgba(210, 200, 180, 0.5)',
          }}
        />
      </div>

      {/* Street labels */}
      <div className="absolute inset-0 pointer-events-none">
        {STREETS.map((street) => (
          <span
            key={street.label}
            className="absolute font-manrope font-medium whitespace-nowrap"
            style={{
              left: `${street.x}%`,
              top: `${street.y}%`,
              transform: `rotate(${street.angle}deg)`,
              fontSize: street.label === 'GUANABARA' ? '14px' : '10px',
              color: street.label === 'GUANABARA' ? 'rgba(120,110,95,0.5)' : 'rgba(120,110,95,0.7)',
              letterSpacing: street.label === 'GUANABARA' ? '6px' : '0.5px',
              fontWeight: street.label === 'GUANABARA' ? 700 : 500,
            }}
          >
            {street.label}
          </span>
        ))}
      </div>

      {/* Property markers */}
      <div className="absolute inset-0">
        {clusters.map((cluster, i) => (
          <div
            key={i}
            className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center rounded-full text-white text-xs font-bold shadow-lg cursor-pointer hover:scale-110 transition-transform z-10"
            style={{
              left: `${cluster.x}%`,
              top: `${cluster.y}%`,
              width: cluster.count > 9 ? '36px' : '32px',
              height: cluster.count > 9 ? '36px' : '32px',
              backgroundColor: '#298ee6',
              border: '3px solid white',
              fontSize: cluster.count > 9 ? '13px' : '12px',
            }}
          >
            {cluster.count}
          </div>
        ))}
      </div>

      {/* Floating controls — top area */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2">
        {/* Pill row — side by side */}
        <div ref={interessesRef} className="relative flex items-center gap-2">
          {/* Interesses pill */}
          <button
            type="button"
            onClick={() => setShowInteresses((prev) => !prev)}
            className="flex items-center gap-2 rounded-full px-4 py-2.5 font-manrope text-sm font-medium text-[#1a1a1a] whitespace-nowrap shrink-0 transition-colors"
            style={{
              background: 'rgba(255,255,255,0.75)',
              backdropFilter: 'blur(8px)',
              WebkitBackdropFilter: 'blur(8px)',
              boxShadow: '0 2px 12px rgba(0,0,0,0.10)',
            }}
          >
            <LocationPinPlusIcon />
            <span>Interesses</span>
            {pointsOfInterest.length > 0 && (
              <span
                className="flex items-center justify-center rounded-full text-white font-manrope text-[10px] font-bold flex-shrink-0"
                style={{ backgroundColor: '#298ee6', width: '20px', height: '20px' }}
              >
                {pointsOfInterest.length}
              </span>
            )}
          </button>

          {/* Ver a rua pill */}
          <button
            type="button"
            className="flex items-center gap-2 rounded-full px-4 py-2.5 font-manrope text-sm font-medium text-[#1a1a1a] whitespace-nowrap shrink-0 transition-colors"
            style={{
              background: 'rgba(255,255,255,0.75)',
              backdropFilter: 'blur(8px)',
              WebkitBackdropFilter: 'blur(8px)',
              boxShadow: '0 2px 12px rgba(0,0,0,0.10)',
            }}
          >
            <PersonWalking20Regular className="size-5" />
            <span>Ver a rua</span>
          </button>

          {/* Interesses dropdown panel */}
          {showInteresses && (
            <div
              className="absolute top-full left-0 mt-2 w-[280px] bg-white rounded-2xl shadow-xl overflow-hidden z-30"
              style={{ animation: 'fade-down 0.18s ease-out' }}
            >
              {/* Header */}
              <div className="flex items-center justify-between px-4 pt-4 pb-3">
                <span className="font-manrope font-bold text-sm text-[#1a1a1a]">
                  Meus interesses
                </span>
                <button
                  type="button"
                  onClick={() => setShowInteresses(false)}
                  className="w-7 h-7 rounded-full bg-[#f2f2f2] flex items-center justify-center text-[#808080] hover:bg-[#e8e8e8] transition-colors"
                >
                  <Dismiss16Regular className="size-4" />
                </button>
              </div>

              {/* POI list */}
              {pointsOfInterest.length === 0 ? (
                <div className="px-4 pb-4 text-center">
                  <p className="font-manrope text-xs text-[#808080] leading-5">
                    Nenhum interesse cadastrado.{' '}
                    <a href="/perfil" className="text-[#298ee6] underline">
                      Configure em seu perfil.
                    </a>
                  </p>
                </div>
              ) : (
                <div className="flex flex-col px-2 pb-3">
                  {pointsOfInterest.map((poi) => (
                    <div
                      key={poi.id}
                      className="flex items-start gap-3 px-2 py-2.5 rounded-xl hover:bg-[#f7f9fc] transition-colors"
                    >
                      <span className="text-lg leading-none flex-shrink-0 mt-0.5">
                        {CATEGORY_ICONS[poi.category] ?? '📍'}
                      </span>
                      <div className="min-w-0">
                        <p className="font-manrope text-xs font-semibold text-[#1a1a1a] truncate">
                          {poi.label}
                        </p>
                        <p className="font-manrope text-[11px] text-[#808080] truncate leading-4">
                          {poi.address}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes fade-down {
          from { opacity: 0; transform: translateY(-6px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      {/* Zoom controls — bottom right */}
      <div className="absolute bottom-6 right-4 flex flex-col shadow-md rounded-lg overflow-hidden z-20">
        <button
          type="button"
          className="flex items-center justify-center w-10 h-10 bg-white text-[#595959] hover:bg-[#f2f2f2] transition-colors text-lg font-medium border-b border-[#e8e8e8]"
        >
          +
        </button>
        <button
          type="button"
          className="flex items-center justify-center w-10 h-10 bg-white text-[#595959] hover:bg-[#f2f2f2] transition-colors text-lg font-medium"
        >
          −
        </button>
      </div>
    </div>
  )
}
