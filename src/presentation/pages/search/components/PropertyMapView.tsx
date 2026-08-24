'use client'

import type { IProperty } from '@/domain/models'
import { Map20Filled } from '@fluentui/react-icons'
import { importLibrary, setOptions } from '@googlemaps/js-api-loader'
import { useEffect, useRef, useState } from 'react'

interface PropertyMapViewProps {
  properties: IProperty[]
}

type LatLng = { lat: number; lng: number }

/* Centro default: São Paulo */
const SP_CENTER: LatLng = { lat: -23.55, lng: -46.63 }

/* ─── Fallback limpo (sem key / mapa indisponível) ─── */
const MapUnavailable = ({ message }: { message: string }) => (
  <div className="flex h-full w-full flex-col items-center justify-center gap-3 rounded-2xl border border-[#e8e8e8] bg-[#f7f7f7] px-6 text-center">
    <div className="flex size-14 items-center justify-center rounded-full bg-[#e9f3fc]">
      <Map20Filled className="size-7 text-[#298ee6]" />
    </div>
    <span className="font-manrope text-base font-bold tracking-[-0.4px] text-[#1a1a1a]">
      {message}
    </span>
  </div>
)

/**
 * "Rua X, nº 118, 114" -> "Rua X, nº 118": o 3o campo e o apto/unidade, que so
 * atrapalha o geocoder.
 */
function stripUnit(street: string): string {
  const m = street.match(/^(.*?,\s*n[º°o]\.?\s*\d+)\s*,.*$/i)
  return m ? m[1] : street
}

/**
 * Endereco COMPLETO pro geocoder.
 *
 * O `address` que vem da Kenlo e so logradouro + numero ("Rua Mendes Paes,
 * n 118") -- sem bairro, cidade nem UF. Antes esta funcao devolvia esse campo
 * SOZINHO quando ele existia, descartando bairro/cidade; com apenas `region=br`
 * no geocode, ruas de nome comum caiam na primeira cidade que o Google achasse
 * no Brasil e o mapa aparecia com pin em Manaus, Salvador e BH num catalogo de
 * SP (medido em 22/08 no /busca do Prontos). Agora o local sempre e anexado.
 */
function buildAddress(p: IProperty): string {
  const local = [p.neighborhood, p.city, p.state].filter(Boolean).join(', ')
  const street = p.address?.trim()
  if (!street) return local
  if (!local) return stripUnit(street)
  // Nao duplica a cidade se ela ja estiver escrita no logradouro.
  const cidade = p.city?.trim().toLowerCase()
  if (cidade && street.toLowerCase().includes(cidade)) return stripUnit(street)
  return `${stripUnit(street)} - ${local}`
}

/** Escapa texto para uso seguro dentro do InfoWindow (HTML). */
function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export const PropertyMapView = ({ properties }: PropertyMapViewProps) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'no-key'>(
    'loading',
  )

  // Refs para cleanup de markers / listeners / map / infowindow
  const mapRef = useRef<google.maps.Map | null>(null)
  const markersRef = useRef<google.maps.Marker[]>([])
  const listenersRef = useRef<google.maps.MapsEventListener[]>([])
  const infoWindowRef = useRef<google.maps.InfoWindow | null>(null)

  useEffect(() => {
    let cancelled = false

    const clearOverlays = () => {
      for (const l of listenersRef.current) l.remove()
      listenersRef.current = []
      for (const m of markersRef.current) m.setMap(null)
      markersRef.current = []
      infoWindowRef.current?.close()
    }

    const init = async () => {
      // (a) Buscar a key de browser
      let key = ''
      try {
        const res = await fetch('/api/maps-key')
        const data = (await res.json()) as { key?: string }
        key = data.key || ''
      } catch {
        key = ''
      }

      if (cancelled) return
      if (!key) {
        setStatus('no-key')
        return
      }

      // (b) Carregar o Maps JS
      let MapsLib: google.maps.MapsLibrary
      try {
        setOptions({ key, v: 'weekly', region: 'BR', language: 'pt-BR' })
        MapsLib = (await importLibrary('maps')) as google.maps.MapsLibrary
      } catch {
        if (!cancelled) setStatus('no-key')
        return
      }
      if (cancelled) return

      const container = containerRef.current
      if (!container) return

      // (c) Coordenadas: usa lat/lng já geocodado (do conteudo, via gateway)
      // direto — instantâneo e confiável; só geocoda no client os que faltam.
      const coords: Record<string, LatLng> = {}
      for (const p of properties) {
        if (typeof p.latitude === 'number' && typeof p.longitude === 'number') {
          coords[p.id] = { lat: p.latitude, lng: p.longitude }
        }
      }
      const items = properties
        .filter((p) => !coords[p.id])
        .map((p) => ({ id: p.id, address: buildAddress(p) }))
        .filter((it) => it.address.length > 0)

      if (items.length > 0) {
        try {
          const res = await fetch('/api/geocode', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ items }),
          })
          const data = (await res.json()) as { coords?: Record<string, LatLng> }
          Object.assign(coords, data.coords || {})
        } catch {
          /* mantém os que já vieram do gateway */
        }
      }
      if (cancelled) return

      // (d) Criar o mapa + markers
      const map = new MapsLib.Map(container, {
        center: SP_CENTER,
        zoom: 11,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
        clickableIcons: false,
      })
      mapRef.current = map

      const infoWindow = new google.maps.InfoWindow()
      infoWindowRef.current = infoWindow

      const bounds = new google.maps.LatLngBounds()
      let placed = 0

      for (const p of properties) {
        const coord = coords[p.id]
        if (!coord) continue

        const marker = new google.maps.Marker({
          position: coord,
          map,
          title: p.title,
        })
        markersRef.current.push(marker)
        bounds.extend(coord)
        placed++

        const safeTitle = escapeHtml(p.title || 'Imóvel')
        const content = `
          <div style="font-family: Manrope, system-ui, sans-serif; max-width: 220px;">
            <div style="font-weight: 700; font-size: 14px; color: #1a1a1a; line-height: 1.3; margin-bottom: 6px;">${safeTitle}</div>
            <a href="/imovel/${encodeURIComponent(p.id)}" style="color: #298ee6; font-size: 13px; font-weight: 600; text-decoration: none;">Ver imóvel →</a>
          </div>
        `

        const listener = marker.addListener('click', () => {
          infoWindow.setContent(content)
          infoWindow.open({ map, anchor: marker })
        })
        listenersRef.current.push(listener)
      }

      // fitBounds em todos; se nada foi colocado, mantém centro default (SP)
      if (placed > 1) {
        map.fitBounds(bounds, 48)
      } else if (placed === 1) {
        map.setCenter(bounds.getCenter())
        map.setZoom(15)
      }

      if (!cancelled) setStatus('ready')
    }

    void init()

    return () => {
      cancelled = true
      clearOverlays()
      mapRef.current = null
    }
  }, [properties])

  if (status === 'no-key') {
    return <MapUnavailable message="Mapa indisponível" />
  }

  const isEmpty = properties.length === 0

  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl">
      {/* Container do mapa — ocupa 100% do pai */}
      <div ref={containerRef} className="absolute inset-0 h-full w-full" />

      {/* Overlay de loading */}
      {status === 'loading' && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[#f7f7f7]">
          <div className="size-8 animate-spin rounded-full border-2 border-[#e8e8e8] border-t-[#298ee6]" />
          <span className="font-manrope text-sm text-[#808080]">
            Carregando mapa…
          </span>
        </div>
      )}

      {/* Overlay de vazio (sem imóveis) */}
      {status === 'ready' && isEmpty && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#f7f7f7]/80 px-6 text-center">
          <span className="font-manrope text-sm text-[#808080]">
            Nenhum imóvel para mostrar no mapa
          </span>
        </div>
      )}
    </div>
  )
}
