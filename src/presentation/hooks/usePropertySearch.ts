'use client'

import type {
  IProperty,
  IPropertyFilter,
  PropertyCategory,
  PropertyPurpose,
  PropertyStage,
  PropertyType,
} from '@/domain/models'
import { fetchProperties } from '@/infra/services/api'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'

/** "breve,obras" -> ['breve','obras']; vazio -> undefined. */
function parseStages(raw: string | null): PropertyStage[] | undefined {
  const lista = (raw || '')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean) as PropertyStage[]
  return lista.length ? lista : undefined
}

export const usePropertySearch = () => {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const [properties, setProperties] = useState<IProperty[]>([])
  // Conjunto COMPLETO dos que casam o filtro (sem paginar) — só p/ o mapa plotar
  // todos os pins, não apenas a página atual.
  const [mapProperties, setMapProperties] = useState<IProperty[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1)
  const typeParam = searchParams.get('type')
  const amenitiesParam = searchParams.get('amenities')
  const typeLabelsParam = searchParams.get('typeLabels')

  const filters: IPropertyFilter = {
    purpose: (searchParams.get('purpose') as PropertyPurpose) || undefined,
    category: (searchParams.get('category') as PropertyCategory) || undefined,
    // `stage` pode vir com vários estágios separados por vírgula (uma aba que
    // junta breve+lançamento+obras). Um só continua funcionando.
    stage: parseStages(searchParams.get('stage')),
    region: (searchParams.get('region') as 'sao-paulo' | 'abc') || undefined,
    type: typeParam
      ? (typeParam.split(',').filter(Boolean) as PropertyType[])
      : undefined,
    minPrice: searchParams.get('minPrice')
      ? Number(searchParams.get('minPrice'))
      : undefined,
    maxPrice: searchParams.get('maxPrice')
      ? Number(searchParams.get('maxPrice'))
      : undefined,
    minArea: searchParams.get('minArea')
      ? Number(searchParams.get('minArea'))
      : undefined,
    maxArea: searchParams.get('maxArea')
      ? Number(searchParams.get('maxArea'))
      : undefined,
    bedrooms: searchParams.get('bedrooms')
      ? Number(searchParams.get('bedrooms'))
      : undefined,
    bathrooms: searchParams.get('bathrooms')
      ? Number(searchParams.get('bathrooms'))
      : undefined,
    parking: searchParams.get('parking')
      ? Number(searchParams.get('parking'))
      : undefined,
    city: searchParams.get('city') || undefined,
    neighborhood: searchParams.get('neighborhood') || undefined,
    deliveryYear: searchParams.get('deliveryYear')
      ? Number(searchParams.get('deliveryYear'))
      : undefined,
    amenities: amenitiesParam
      ? amenitiesParam.split(',').filter(Boolean)
      : undefined,
    query: searchParams.get('query') || searchParams.get('q') || undefined,
    conditioned:
      (searchParams.get('conditioned') as 'Sim' | 'Nao' | 'Indiferente') ||
      undefined,
    furnished:
      (searchParams.get('furnished') as 'Sim' | 'Nao' | 'Indiferente') ||
      undefined,
    petFriendly:
      (searchParams.get('petFriendly') as 'Sim' | 'Nao' | 'Indiferente') ||
      undefined,
    typeLabels: typeLabelsParam
      ? typeLabelsParam.split(',').filter(Boolean)
      : undefined,
  }

  const sortBy =
    (searchParams.get('sort') as
      | 'relevance'
      | 'price_asc'
      | 'price_desc'
      | 'newest') || 'relevance'

  const search = useCallback(async () => {
    setLoading(true)
    try {
      const result = await fetchProperties({
        ...filters,
        page,
        perPage: 20,
        sortBy,
      })
      setProperties(result.properties)
      setTotal(result.total)
      setTotalPages(result.totalPages)
      // Todos os que casam (p/ o mapa mostrar todos os pins). Fetch leve à parte.
      fetchProperties({ ...filters, page: 1, perPage: 1000, sortBy })
        .then((all) => setMapProperties(all.properties))
        .catch(() => setMapProperties(result.properties))
    } finally {
      setLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, searchParams.toString()])

  useEffect(() => {
    search()
  }, [search])

  const updateFilter = (
    key: string,
    value: string | number | undefined | null,
  ) => {
    const params = new URLSearchParams(searchParams.toString())
    if (value === undefined || value === '' || value === null) {
      params.delete(key)
    } else {
      params.set(key, String(value))
    }
    params.set('page', '1')
    setPage(1)
    router.push(pathname + '?' + params.toString())
  }

  const updateFilters = (
    updates: Record<string, string | number | undefined | null>,
  ) => {
    const params = new URLSearchParams(searchParams.toString())
    for (const [key, value] of Object.entries(updates)) {
      if (value === undefined || value === '' || value === null) {
        params.delete(key)
      } else {
        params.set(key, String(value))
      }
    }
    params.set('page', '1')
    setPage(1)
    router.push(pathname + '?' + params.toString())
  }

  const clearFilters = () => {
    router.push(pathname)
    setPage(1)
  }

  const goToPage = (p: number) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set('page', String(p))
    setPage(p)
    router.push(pathname + '?' + params.toString())
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return {
    properties,
    mapProperties,
    total,
    totalPages,
    page,
    loading,
    filters,
    sortBy,
    updateFilter,
    updateFilters,
    clearFilters,
    goToPage,
  }
}
