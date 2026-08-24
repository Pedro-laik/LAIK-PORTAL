import type {
  IProperty,
  IPropertySearchParams,
  IPropertySearchResult,
} from '@/domain/models'
import type { IKenloPropertyResponse } from '@/domain/models/kenlo-property'
import { kenloConfig } from '@/infra/config/kenlo'
import { KenloPropertyConverter } from '@/infra/converters/KenloPropertyConverter'

/**
 * Gateway real para a Kenlo Open API de imóveis.
 * GET /v1/properties — lista imóveis com filtros
 * GET /v1/properties/{id_kenlo} — detalhe de um imóvel
 *
 * Autenticação via headers: x-api-key + x-channel-integration-id
 */
export class KenloPropertyGateway {
  private readonly converter = new KenloPropertyConverter()
  private readonly baseUrl: string
  private readonly apiKey: string
  private readonly channelId: number
  private readonly agencyId: string

  constructor(config?: {
    baseUrl?: string
    apiKey?: string
    channelIntegrationId?: number
    agencyId?: string
  }) {
    this.baseUrl = config?.baseUrl || kenloConfig.properties.baseUrl
    this.apiKey = config?.apiKey || kenloConfig.properties.apiKey
    this.channelId = config?.channelIntegrationId || kenloConfig.properties.channelIntegrationId
    this.agencyId = config?.agencyId || kenloConfig.properties.agencyId
  }

  private getHeaders(): Record<string, string> {
    return {
      'x-api-key': this.apiKey,
      'x-channel-integration-id': String(this.channelId),
      'Content-Type': 'application/json',
    }
  }

  /**
   * Busca imóveis com filtros e paginação.
   * Mapeia os filtros internos para os query params da Kenlo Open API.
   */
  async searchProperties(params: IPropertySearchParams): Promise<IPropertySearchResult> {
    const { filters, page, perPage } = params

    // Montar query params
    const queryParams = new URLSearchParams()
    queryParams.set('agencyID', this.agencyId)
    queryParams.set('numberPage', String(page))
    queryParams.set('numberLines', String(perPage))

    if (filters.city) queryParams.set('city', filters.city)
    if (filters.neighborhood) queryParams.set('neighborhood', filters.neighborhood)

    // Mapear purpose para finalityType
    if (filters.purpose === 'comprar') queryParams.set('finalityType', 'venda')
    if (filters.purpose === 'alugar') queryParams.set('finalityType', 'aluguel')

    // Faixas de preço
    if (filters.purpose === 'alugar') {
      if (filters.minPrice) queryParams.set('rentalStart', String(filters.minPrice))
      if (filters.maxPrice) queryParams.set('rentalEnd', String(filters.maxPrice))
    } else {
      if (filters.minPrice) queryParams.set('salesStart', String(filters.minPrice))
      if (filters.maxPrice) queryParams.set('salesEnd', String(filters.maxPrice))
    }

    const url = `${this.baseUrl}/v1/properties?${queryParams.toString()}`

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: this.getHeaders(),
        next: { revalidate: 300 }, // Cache de 5 min no Next.js
      })

      if (!response.ok) {
        const errorBody = await response.json().catch(() => null)
        console.error('[KenloPropertyGateway] Error:', response.status, errorBody)

        if (response.status === 429) {
          const retryAfter = errorBody?.retryAfter || 60
          console.warn(`[KenloPropertyGateway] Rate limited. Retry after ${retryAfter}s`)
        }

        return { properties: [], total: 0, page, totalPages: 0 }
      }

      const data: IKenloPropertyResponse = await response.json()

      // Converter propriedades da Kenlo para modelo interno
      let properties = data.properties.map((p) => this.converter.convert(p))

      // Filtros adicionais que a API não suporta nativamente
      properties = this.applyLocalFilters(properties, filters)

      // Estimativa de total (API Kenlo não retorna total explícito na paginação)
      const total = properties.length < perPage ? (page - 1) * perPage + properties.length : page * perPage + 1
      const totalPages = Math.ceil(total / perPage)

      return { properties, total, page, totalPages }
    } catch (error) {
      console.error('[KenloPropertyGateway] Fetch error:', error)
      return { properties: [], total: 0, page, totalPages: 0 }
    }
  }

  /**
   * Busca um imóvel específico pelo ID Kenlo.
   */
  async getPropertyById(idKenlo: string): Promise<IProperty | null> {
    const url = `${this.baseUrl}/v1/properties/${idKenlo}`

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: this.getHeaders(),
        next: { revalidate: 300 },
      })

      if (!response.ok) {
        if (response.status === 404) return null
        console.error('[KenloPropertyGateway] Error:', response.status)
        return null
      }

      const data: IKenloPropertyResponse = await response.json()

      if (!data.properties || data.properties.length === 0) return null

      return this.converter.convert(data.properties[0])
    } catch (error) {
      console.error('[KenloPropertyGateway] Fetch error:', error)
      return null
    }
  }

  /**
   * Aplica filtros que a Kenlo Open API não suporta nativamente
   * (quartos, banheiros, vagas, área, tipo, amenities, busca textual)
   */
  private applyLocalFilters(properties: IProperty[], filters: IPropertySearchParams['filters']): IProperty[] {
    let results = properties

    if (filters.type && filters.type.length > 0) {
      results = results.filter((p) => filters.type!.includes(p.type))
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

    if (filters.amenities && filters.amenities.length > 0) {
      results = results.filter((p) =>
        filters.amenities!.every((a) =>
          p.amenities.some((pa) => pa.toLowerCase().includes(a.toLowerCase()))
        )
      )
    }

    if (filters.query) {
      const q = filters.query.toLowerCase()
      results = results.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.address.toLowerCase().includes(q) ||
          p.neighborhood.toLowerCase().includes(q) ||
          p.city.toLowerCase().includes(q) ||
          p.code.toLowerCase().includes(q)
      )
    }

    return results
  }
}
