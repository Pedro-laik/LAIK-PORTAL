'use client'

import {
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import type { IProperty } from '@/domain/models'

/* ── Types ── */

export interface FavoriteListProfile {
  propertyType?: string
  location?: string
  priceMin?: number
  priceMax?: number
  bedrooms?: number
  bathrooms?: number
  parking?: number
}

export interface FavoriteList {
  id: string
  name: string
  propertyIds: string[]
  profile?: FavoriteListProfile
  createdAt: string
}

interface FavoritesContextValue {
  lists: FavoriteList[]
  defaultListId: string | null

  /* List CRUD */
  createList: (name: string) => string // returns new list id
  deleteList: (listId: string) => void
  renameList: (listId: string, name: string) => void
  updateListProfile: (listId: string, profile: FavoriteListProfile) => void

  /* Property ↔ List */
  addToList: (listId: string, propertyId: string) => void
  removeFromList: (listId: string, propertyId: string) => void
  moveToList: (fromListId: string, toListId: string, propertyId: string) => void
  getListsForProperty: (propertyId: string) => FavoriteList[]

  /* Default list */
  setDefaultList: (listId: string) => void

  /* Modal flow control — used by FavoritesFlowManager */
  flowState: FavoritesFlowState
  openFavoriteFlow: (propertyId: string, property?: IProperty) => void
  closeFlow: () => void
  advanceFlow: (action: FlowAction) => void
  setFlowStep: (step: FavoritesFlowStep) => void
}

export type FavoritesFlowStep =
  | 'idle'
  | 'select-list'
  | 'create-list'
  | 'property-profile'

export interface FavoritesFlowState {
  step: FavoritesFlowStep
  propertyId: string | null
  /** Snapshot of the property being favorited — needed so toggleFavorite can
   *  cache real (non-mock) properties when the flow finally favorites it. */
  property: IProperty | null
  /** The list that was just created (used to advance to profile step) */
  newListId: string | null
}

export type FlowAction =
  | { type: 'select-list'; listId: string }
  | { type: 'create-list'; name: string }
  | { type: 'save-profile'; profile: FavoriteListProfile }
  | { type: 'skip-profile' }

/* ── Context ── */

const FavoritesContext = createContext<FavoritesContextValue | null>(null)

/* ── Storage ── */

const LISTS_KEY = 'portal-favorite-lists'
const DEFAULT_LIST_KEY = 'portal-default-favorite-list'

function readLists(): FavoriteList[] {
  try {
    const stored =
      typeof window !== 'undefined' ? localStorage.getItem(LISTS_KEY) : null
    return stored ? JSON.parse(stored) : []
  } catch {
    return []
  }
}

function writeLists(lists: FavoriteList[]) {
  localStorage.setItem(LISTS_KEY, JSON.stringify(lists))
}

function readDefaultListId(): string | null {
  try {
    return typeof window !== 'undefined'
      ? localStorage.getItem(DEFAULT_LIST_KEY)
      : null
  } catch {
    return null
  }
}

function writeDefaultListId(id: string | null) {
  if (id) {
    localStorage.setItem(DEFAULT_LIST_KEY, id)
  } else {
    localStorage.removeItem(DEFAULT_LIST_KEY)
  }
}

/* ── Provider ── */

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [lists, setLists] = useState<FavoriteList[]>([])
  const [defaultListId, setDefaultListIdState] = useState<string | null>(null)
  const [flowState, setFlowState] = useState<FavoritesFlowState>({
    step: 'idle',
    propertyId: null,
    property: null,
    newListId: null,
  })

  /* Hydrate */
  useEffect(() => {
    setLists(readLists())
    setDefaultListIdState(readDefaultListId())
  }, [])

  /* Persist */
  const persistLists = useCallback((next: FavoriteList[]) => {
    setLists(next)
    writeLists(next)
  }, [])

  /* ── List CRUD ── */

  const createList = useCallback(
    (name: string) => {
      const id = `list-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
      const newList: FavoriteList = {
        id,
        name,
        propertyIds: [],
        createdAt: new Date().toISOString(),
      }
      const next = [...lists, newList]
      persistLists(next)
      return id
    },
    [lists, persistLists],
  )

  const deleteList = useCallback(
    (listId: string) => {
      persistLists(lists.filter((l) => l.id !== listId))
      if (defaultListId === listId) {
        setDefaultListIdState(null)
        writeDefaultListId(null)
      }
    },
    [lists, defaultListId, persistLists],
  )

  const renameList = useCallback(
    (listId: string, name: string) => {
      persistLists(lists.map((l) => (l.id === listId ? { ...l, name } : l)))
    },
    [lists, persistLists],
  )

  const updateListProfile = useCallback(
    (listId: string, profile: FavoriteListProfile) => {
      persistLists(lists.map((l) => (l.id === listId ? { ...l, profile } : l)))
    },
    [lists, persistLists],
  )

  /* ── Property ↔ List ── */

  const addToList = useCallback(
    (listId: string, propertyId: string) => {
      persistLists(
        lists.map((l) =>
          l.id === listId && !l.propertyIds.includes(propertyId)
            ? { ...l, propertyIds: [...l.propertyIds, propertyId] }
            : l,
        ),
      )
    },
    [lists, persistLists],
  )

  const removeFromList = useCallback(
    (listId: string, propertyId: string) => {
      persistLists(
        lists.map((l) =>
          l.id === listId
            ? {
                ...l,
                propertyIds: l.propertyIds.filter((id) => id !== propertyId),
              }
            : l,
        ),
      )
    },
    [lists, persistLists],
  )

  const moveToList = useCallback(
    (fromListId: string, toListId: string, propertyId: string) => {
      persistLists(
        lists.map((l) => {
          if (l.id === fromListId) {
            return {
              ...l,
              propertyIds: l.propertyIds.filter((id) => id !== propertyId),
            }
          }
          if (l.id === toListId && !l.propertyIds.includes(propertyId)) {
            return { ...l, propertyIds: [...l.propertyIds, propertyId] }
          }
          return l
        }),
      )
    },
    [lists, persistLists],
  )

  const getListsForProperty = useCallback(
    (propertyId: string) =>
      lists.filter((l) => l.propertyIds.includes(propertyId)),
    [lists],
  )

  /* ── Default list ── */

  const setDefaultList = useCallback((listId: string) => {
    setDefaultListIdState(listId)
    writeDefaultListId(listId)
  }, [])

  /* ── Flow control ── */

  const openFavoriteFlow = useCallback((propertyId: string, property?: IProperty) => {
    // ALWAYS open the select-list modal — the user decides everything.
    // If no lists exist, the modal itself shows an empty state + "Criar nova lista".
    setFlowState({ step: 'select-list', propertyId, property: property ?? null, newListId: null })
  }, [])

  const closeFlow = useCallback(() => {
    setFlowState({ step: 'idle', propertyId: null, property: null, newListId: null })
  }, [])

  const setFlowStep = useCallback((step: FavoritesFlowStep) => {
    setFlowState((prev) => ({ ...prev, step }))
  }, [])

  const advanceFlow = useCallback(
    (action: FlowAction) => {
      const { propertyId } = flowState

      switch (action.type) {
        case 'select-list': {
          // User picked a list → add property, set as default
          if (propertyId) {
            const next = lists.map((l) =>
              l.id === action.listId && !l.propertyIds.includes(propertyId)
                ? { ...l, propertyIds: [...l.propertyIds, propertyId] }
                : l,
            )
            persistLists(next)
          }
          setDefaultList(action.listId)
          setFlowState({ step: 'idle', propertyId: null, property: null, newListId: null })
          break
        }
        case 'create-list': {
          const id = `list-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
          const newList: FavoriteList = {
            id,
            name: action.name,
            propertyIds: propertyId ? [propertyId] : [],
            createdAt: new Date().toISOString(),
          }
          persistLists([...lists, newList])
          setDefaultList(id)
          // Close flow — no profile step needed
          setFlowState({ step: 'idle', propertyId: null, property: null, newListId: null })
          break
        }
        case 'save-profile': {
          if (flowState.newListId) {
            persistLists(
              lists.map((l) =>
                l.id === flowState.newListId
                  ? { ...l, profile: action.profile }
                  : l,
              ),
            )
          }
          setFlowState({ step: 'idle', propertyId: null, property: null, newListId: null })
          break
        }
        case 'skip-profile': {
          setFlowState({ step: 'idle', propertyId: null, property: null, newListId: null })
          break
        }
      }
    },
    [flowState, lists, persistLists, setDefaultList],
  )

  const value = useMemo<FavoritesContextValue>(
    () => ({
      lists,
      defaultListId,
      createList,
      deleteList,
      renameList,
      updateListProfile,
      addToList,
      removeFromList,
      moveToList,
      getListsForProperty,
      setDefaultList,
      flowState,
      openFavoriteFlow,
      closeFlow,
      advanceFlow,
      setFlowStep,
    }),
    [
      lists,
      defaultListId,
      createList,
      deleteList,
      renameList,
      updateListProfile,
      addToList,
      removeFromList,
      moveToList,
      getListsForProperty,
      setDefaultList,
      flowState,
      openFavoriteFlow,
      closeFlow,
      advanceFlow,
      setFlowStep,
    ],
  )

  return (
    <FavoritesContext.Provider value={value}>
      {children}
    </FavoritesContext.Provider>
  )
}

/* ── Hook ── */

export function useFavorites() {
  const ctx = useContext(FavoritesContext)
  if (!ctx) {
    throw new Error('useFavorites must be used within FavoritesProvider')
  }
  return ctx
}
