import type {
  IProperty,
  IPropertySearchParams,
  IPropertySearchResult,
} from '@/domain/models'
import { MOCK_PROPERTIES } from '@/infra/mocks/properties'
import { matchesCategory, parseEntregaDate } from '@/infra/config/abyaraCategory'

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const parsePriceToCents = (price: string): number => {
  const cleaned = price.replace(/[^\d,]/g, '').replace(',', '.')
  return parseFloat(cleaned) || 0
}

export class MockPropertyGateway {
  async searchProperties(params: IPropertySearchParams): Promise<IPropertySearchResult> {
    await delay(300)

    const { filters, page, perPage, sortBy } = params
    // Filter out sold properties from search listings
    let results = MOCK_PROPERTIES.filter((p) => !p.sold)

    if (filters.query) {
      const q = filters.query.toLowerCase()
      results = results.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.address.toLowerCase().includes(q) ||
          p.neighborhood.toLowerCase().includes(q) ||
          p.city.toLowerCase().includes(q),
      )
    }

    if (filters.purpose) {
      results = results.filter((p) => p.purpose.includes(filters.purpose!))
    }

    if (filters.type && filters.type.length > 0) {
      results = results.filter((p) => filters.type!.includes(p.type))
    }

    if (filters.city) {
      results = results.filter(
        (p) => p.city.toLowerCase() === filters.city!.toLowerCase(),
      )
    }

    if (filters.neighborhood) {
      results = results.filter(
        (p) => p.neighborhood.toLowerCase() === filters.neighborhood!.toLowerCase(),
      )
    }

    if (filters.category) {
      results = results.filter((p) => matchesCategory(p, filters.category))
    }

    if (filters.deliveryYear) {
      results = results.filter(
        (p) => parseEntregaDate(p.entrega)?.year === filters.deliveryYear,
      )
    }

    if (filters.bedrooms) {
      results = results.filter((p) => p.bedrooms >= filters.bedrooms!)
    }

    if (filters.bathrooms) {
      results = results.filter((p) => p.bathrooms >= filters.bathrooms!)
    }

    if (filters.parking) {
      results = results.filter((p) => p.parking >= filters.parking!)
    }

    if (filters.minArea) {
      results = results.filter((p) => p.area >= filters.minArea!)
    }

    if (filters.maxArea) {
      results = results.filter((p) => p.area <= filters.maxArea!)
    }

    if (filters.minPrice) {
      results = results.filter(
        (p) => parsePriceToCents(p.salePrice || p.rentPrice) >= filters.minPrice!,
      )
    }

    if (filters.maxPrice) {
      results = results.filter(
        (p) => parsePriceToCents(p.salePrice || p.rentPrice) <= filters.maxPrice!,
      )
    }

    if (filters.amenities && filters.amenities.length > 0) {
      results = results.filter((p) =>
        filters.amenities!.every((a) => p.amenities.includes(a)),
      )
    }

    if (sortBy === 'price_asc') {
      results.sort(
        (a, b) =>
          parsePriceToCents(a.salePrice || a.rentPrice) -
          parsePriceToCents(b.salePrice || b.rentPrice),
      )
    } else if (sortBy === 'price_desc') {
      results.sort(
        (a, b) =>
          parsePriceToCents(b.salePrice || b.rentPrice) -
          parsePriceToCents(a.salePrice || a.rentPrice),
      )
    } else if (sortBy === 'newest') {
      results.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      )
    }

    const total = results.length
    const totalPages = Math.ceil(total / perPage)
    const start = (page - 1) * perPage
    const paginatedProperties = results.slice(start, start + perPage)

    return {
      properties: paginatedProperties,
      total,
      page,
      totalPages,
    }
  }

  async getPropertyById(id: string): Promise<IProperty> {
    await delay(300)

    const property = MOCK_PROPERTIES.find((p) => p.id === id)
    if (!property) {
      throw new Error(`Property with id "${id}" not found`)
    }
    return property
  }
}
