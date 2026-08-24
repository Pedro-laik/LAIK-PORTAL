'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { IProperty } from '@/domain/models'
import { MOCK_PROPERTIES } from '@/infra/mocks'

/* ── Types ── */

type PropertyCache = Record<string, IProperty>

interface PropertyActionsState {
  favoriteIds: Set<string>
  discardIds: Set<string>
  visitIds: Set<string>
  /** Snapshot of the full property behind each id (favoriteIds ⊇ keys — some
   *  older/mock ids may have no snapshot; callers fall back to MOCK_PROPERTIES). */
  favoritePropertyCache: PropertyCache
  discardPropertyCache: PropertyCache
  visitPropertyCache: PropertyCache
  isLoggedIn: boolean
}

interface PropertyActionsContextValue extends PropertyActionsState {
  toggleFavorite: (propertyId: string, property?: IProperty) => void
  toggleDiscard: (propertyId: string, property?: IProperty) => void
  toggleVisit: (propertyId: string, property?: IProperty) => void
  isFavorite: (propertyId: string) => boolean
  isDiscarded: (propertyId: string) => boolean
  isVisited: (propertyId: string) => boolean
  setLoggedIn: (v: boolean) => void
}

/* ── Context ── */

const PropertyActionsContext = createContext<PropertyActionsContextValue | null>(null)

/* ── Storage keys ── */
const FAVORITES_KEY = 'mobi-favorites'
const DISCARDS_KEY = 'mobi-discards'
const VISITS_KEY = 'mobi-visits'
const AUTH_KEY = 'mobi-logged-in'

// Snapshot caches: os imóveis reais (API Kenlo/Abyara) não existem no
// MOCK_PROPERTIES estático — sem isso, favoritar/descartar/visitar um imóvel
// real salva o id mas as páginas de listagem não conseguem montar o card.
const FAVORITES_CACHE_KEY = 'mobi-favorites-cache'
const DISCARDS_CACHE_KEY = 'mobi-discards-cache'
const VISITS_CACHE_KEY = 'mobi-visits-cache'

function readIds(key: string): string[] {
  try {
    const stored = typeof window !== 'undefined' ? localStorage.getItem(key) : null
    return stored ? JSON.parse(stored) : []
  } catch {
    return []
  }
}

function writeIds(key: string, ids: Set<string>) {
  localStorage.setItem(key, JSON.stringify([...ids]))
}

function readCache(key: string): PropertyCache {
  try {
    const stored = typeof window !== 'undefined' ? localStorage.getItem(key) : null
    return stored ? JSON.parse(stored) : {}
  } catch {
    return {}
  }
}

function writeCache(key: string, cache: PropertyCache) {
  localStorage.setItem(key, JSON.stringify(cache))
}

/** Drop ids saved before the snapshot cache existed (or from a real-API id that
 *  never got cached) — otherwise the badge keeps counting items that can never
 *  render, since there's no property data to show them with. */
function pruneOrphaned(ids: string[], cache: PropertyCache): string[] {
  return ids.filter((id) => cache[id] || MOCK_PROPERTIES.some((p) => p.id === id))
}

/* ── Provider ── */

export function PropertyActionsProvider({ children }: { children: ReactNode }) {
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set())
  const [discardIds, setDiscardIds] = useState<Set<string>>(new Set())
  const [visitIds, setVisitIds] = useState<Set<string>>(new Set())
  const [favoritePropertyCache, setFavoritePropertyCache] = useState<PropertyCache>({})
  const [discardPropertyCache, setDiscardPropertyCache] = useState<PropertyCache>({})
  const [visitPropertyCache, setVisitPropertyCache] = useState<PropertyCache>({})
  const [isLoggedIn, setLoggedIn] = useState(false)

  // Hydrate from localStorage on mount
  useEffect(() => {
    const favCache = readCache(FAVORITES_CACHE_KEY)
    const disCache = readCache(DISCARDS_CACHE_KEY)
    const visCache = readCache(VISITS_CACHE_KEY)

    const favIds = readIds(FAVORITES_KEY)
    const disIds = readIds(DISCARDS_KEY)
    const visIds = readIds(VISITS_KEY)

    const prunedFav = pruneOrphaned(favIds, favCache)
    const prunedDis = pruneOrphaned(disIds, disCache)
    const prunedVis = pruneOrphaned(visIds, visCache)

    setFavoriteIds(new Set(prunedFav))
    setDiscardIds(new Set(prunedDis))
    setVisitIds(new Set(prunedVis))
    setFavoritePropertyCache(favCache)
    setDiscardPropertyCache(disCache)
    setVisitPropertyCache(visCache)
    setLoggedIn(localStorage.getItem(AUTH_KEY) === 'true')

    // Persist the pruned lists so the stale ids don't keep coming back.
    if (prunedFav.length !== favIds.length) writeIds(FAVORITES_KEY, new Set(prunedFav))
    if (prunedDis.length !== disIds.length) writeIds(DISCARDS_KEY, new Set(prunedDis))
    if (prunedVis.length !== visIds.length) writeIds(VISITS_KEY, new Set(prunedVis))
  }, [])

  const toggleFavorite = useCallback((propertyId: string, property?: IProperty) => {
    setFavoriteIds((prev) => {
      const wasFavorite = prev.has(propertyId)
      const next = new Set(prev)
      if (wasFavorite) {
        next.delete(propertyId)
      } else {
        next.add(propertyId)
      }
      writeIds(FAVORITES_KEY, next)

      setFavoritePropertyCache((prevCache) => {
        const nextCache = { ...prevCache }
        if (wasFavorite) {
          delete nextCache[propertyId]
        } else if (property) {
          nextCache[propertyId] = property
        }
        writeCache(FAVORITES_CACHE_KEY, nextCache)
        return nextCache
      })

      return next
    })
  }, [])

  const toggleDiscard = useCallback((propertyId: string, property?: IProperty) => {
    setDiscardIds((prev) => {
      const wasDiscarded = prev.has(propertyId)
      const next = new Set(prev)
      if (wasDiscarded) {
        next.delete(propertyId)
      } else {
        next.add(propertyId)
        // Discarding — also remove from favorites and visits
        setFavoriteIds((prevFav) => {
          if (!prevFav.has(propertyId)) return prevFav
          const nextFav = new Set(prevFav)
          nextFav.delete(propertyId)
          writeIds(FAVORITES_KEY, nextFav)
          return nextFav
        })
        setFavoritePropertyCache((prevCache) => {
          if (!(propertyId in prevCache)) return prevCache
          const nextCache = { ...prevCache }
          delete nextCache[propertyId]
          writeCache(FAVORITES_CACHE_KEY, nextCache)
          return nextCache
        })
        setVisitIds((prevVis) => {
          if (!prevVis.has(propertyId)) return prevVis
          const nextVis = new Set(prevVis)
          nextVis.delete(propertyId)
          writeIds(VISITS_KEY, nextVis)
          return nextVis
        })
        setVisitPropertyCache((prevCache) => {
          if (!(propertyId in prevCache)) return prevCache
          const nextCache = { ...prevCache }
          delete nextCache[propertyId]
          writeCache(VISITS_CACHE_KEY, nextCache)
          return nextCache
        })
      }
      writeIds(DISCARDS_KEY, next)

      setDiscardPropertyCache((prevCache) => {
        const nextCache = { ...prevCache }
        if (wasDiscarded) {
          delete nextCache[propertyId]
        } else if (property) {
          nextCache[propertyId] = property
        }
        writeCache(DISCARDS_CACHE_KEY, nextCache)
        return nextCache
      })

      return next
    })
  }, [])

  const toggleVisit = useCallback((propertyId: string, property?: IProperty) => {
    setVisitIds((prev) => {
      const wasVisited = prev.has(propertyId)
      const next = new Set(prev)
      if (wasVisited) {
        next.delete(propertyId)
      } else {
        next.add(propertyId)
      }
      writeIds(VISITS_KEY, next)

      setVisitPropertyCache((prevCache) => {
        const nextCache = { ...prevCache }
        if (wasVisited) {
          delete nextCache[propertyId]
        } else if (property) {
          nextCache[propertyId] = property
        }
        writeCache(VISITS_CACHE_KEY, nextCache)
        return nextCache
      })

      return next
    })
  }, [])

  const isFavorite = useCallback(
    (id: string) => favoriteIds.has(id),
    [favoriteIds]
  )
  const isDiscarded = useCallback(
    (id: string) => discardIds.has(id),
    [discardIds]
  )
  const isVisited = useCallback(
    (id: string) => visitIds.has(id),
    [visitIds]
  )

  const handleSetLoggedIn = useCallback((v: boolean) => {
    setLoggedIn(v)
    localStorage.setItem(AUTH_KEY, String(v))
  }, [])

  const value = useMemo<PropertyActionsContextValue>(
    () => ({
      favoriteIds,
      discardIds,
      visitIds,
      favoritePropertyCache,
      discardPropertyCache,
      visitPropertyCache,
      isLoggedIn,
      toggleFavorite,
      toggleDiscard,
      toggleVisit,
      isFavorite,
      isDiscarded,
      isVisited,
      setLoggedIn: handleSetLoggedIn,
    }),
    [
      favoriteIds,
      discardIds,
      visitIds,
      favoritePropertyCache,
      discardPropertyCache,
      visitPropertyCache,
      isLoggedIn,
      toggleFavorite,
      toggleDiscard,
      toggleVisit,
      isFavorite,
      isDiscarded,
      isVisited,
      handleSetLoggedIn,
    ]
  )

  return (
    <PropertyActionsContext.Provider value={value}>
      {children}
    </PropertyActionsContext.Provider>
  )
}

/* ── Hook ── */

export function usePropertyActions() {
  const ctx = useContext(PropertyActionsContext)
  if (!ctx) {
    throw new Error('usePropertyActions must be used within PropertyActionsProvider')
  }
  return ctx
}
