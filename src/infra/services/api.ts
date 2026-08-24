/**
 * Serviço client-side para consumir as API routes do portal.
 * O frontend NUNCA fala direto com as APIs externas (Kenlo).
 * Tudo passa pelas nossas API routes que protegem os tokens.
 */

import type {
  IProperty,
  IPropertyFilter,
  IPropertySearchResult,
} from '@/domain/models'

const API_BASE = '/api'

// ============================================================
// IMÓVEIS
// ============================================================

export async function fetchProperties(
  filters: IPropertyFilter & {
    page?: number
    perPage?: number
    sortBy?: string
  },
): Promise<IPropertySearchResult> {
  const params = new URLSearchParams()

  if (filters.purpose) params.set('purpose', filters.purpose)
  if (filters.category) params.set('category', filters.category)
  if (filters.stage) {
    // Lista vira "a,b,c" — mesma convenção do `type`.
    const stages = Array.isArray(filters.stage)
      ? filters.stage
      : [filters.stage]
    if (stages.length) params.set('stage', stages.join(','))
  }
  if (filters.region) params.set('region', filters.region)
  if (filters.type?.length) params.set('type', filters.type.join(','))
  if (filters.city) params.set('city', filters.city)
  if (filters.neighborhood) params.set('neighborhood', filters.neighborhood)
  if (filters.deliveryYear)
    params.set('deliveryYear', String(filters.deliveryYear))
  if (filters.minPrice) params.set('minPrice', String(filters.minPrice))
  if (filters.maxPrice) params.set('maxPrice', String(filters.maxPrice))
  if (filters.minArea) params.set('minArea', String(filters.minArea))
  if (filters.maxArea) params.set('maxArea', String(filters.maxArea))
  if (filters.bedrooms) params.set('bedrooms', String(filters.bedrooms))
  if (filters.bathrooms) params.set('bathrooms', String(filters.bathrooms))
  if (filters.parking) params.set('parking', String(filters.parking))
  if (filters.amenities?.length)
    params.set('amenities', filters.amenities.join(','))
  if (filters.query) params.set('query', filters.query)
  if (filters.page) params.set('page', String(filters.page))
  if (filters.perPage) params.set('perPage', String(filters.perPage))
  if (filters.sortBy) params.set('sortBy', filters.sortBy)

  const response = await fetch(`${API_BASE}/properties?${params.toString()}`)

  if (!response.ok) {
    throw new Error(`Erro ao buscar imóveis: ${response.status}`)
  }

  return response.json()
}

export async function fetchPropertyById(id: string): Promise<IProperty> {
  const response = await fetch(`${API_BASE}/properties/${id}`)

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error('Imóvel não encontrado')
    }
    throw new Error(`Erro ao buscar imóvel: ${response.status}`)
  }

  return response.json()
}

// ============================================================
// LEADS
// ============================================================

export interface SubmitLeadParams {
  name: string
  email: string
  phone?: string
  propertyCode?: string
  purpose?: 'sale' | 'rent'
  message?: string
  source?: string
}

export interface SubmitLeadResult {
  success: boolean
  error?: string
  details?: string[]
}

export async function submitLead(
  params: SubmitLeadParams,
): Promise<SubmitLeadResult> {
  // Anexa a jornada (empreendimentos vistos) + campanha (UTM/GTM) ao lead, pra
  // aparecer na descrição no CRM/Sigavi. Import dinâmico: só client, sem quebrar SSR.
  let ctx: { campaign?: string; source?: string; journey: string[] } = {
    journey: [],
  }
  try {
    const { getLeadContext } = await import('@/infra/tracking/leadJourney')
    ctx = getLeadContext()
  } catch {
    /* ignora */
  }

  const response = await fetch(`${API_BASE}/leads`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...params,
      campaign: ctx.campaign,
      utmSource: ctx.source,
      journey: ctx.journey,
    }),
  })

  const data = await response.json()

  if (!response.ok) {
    return {
      success: false,
      error: data.error || 'Erro ao enviar dados',
      details: data.details,
    }
  }

  return { success: true }
}

// ============================================================
// WHATSAPP
// ============================================================

export interface OpenWhatsAppParams {
  name: string
  email?: string
  phone?: string
  propertyCode?: string
  brokerPhone: string
  purpose?: 'sale' | 'rent'
}

export interface OpenWhatsAppResult {
  success: boolean
  whatsappUrl?: string
  leadSent?: boolean
  error?: string
}

export async function openWhatsApp(
  params: OpenWhatsAppParams,
): Promise<OpenWhatsAppResult> {
  const response = await fetch(`${API_BASE}/whatsapp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  })

  const data = await response.json()

  if (!response.ok) {
    return {
      success: false,
      error: data.error || 'Erro ao gerar link WhatsApp',
    }
  }

  return data
}

// ============================================================
// VISITAS
// ============================================================

export interface ScheduleVisitParams {
  name: string
  email: string
  phone: string
  propertyCode: string
  date: string // YYYY-MM-DD
  time: string // HH:MM
  purpose?: 'sale' | 'rent'
  message?: string
}

export interface ScheduleVisitResult {
  success: boolean
  visit?: {
    propertyCode: string
    date: string
    time: string
    name: string
    status: string
  }
  error?: string
  details?: string[]
}

export async function scheduleVisit(
  params: ScheduleVisitParams,
): Promise<ScheduleVisitResult> {
  const response = await fetch(`${API_BASE}/visits`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  })

  const data = await response.json()

  if (!response.ok) {
    return {
      success: false,
      error: data.error || 'Erro ao agendar visita',
      details: data.details,
    }
  }

  return data
}

// ============================================================
// HEALTH
// ============================================================

export async function checkHealth(): Promise<{
  status: string
  integrations: Record<string, string>
}> {
  const response = await fetch(`${API_BASE}/health`)
  return response.json()
}
