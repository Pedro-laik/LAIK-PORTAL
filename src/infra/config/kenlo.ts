// Configuração das integrações Kenlo (legado).
// Segredos (apiKey, token) são lidos de env vars server-side e NUNCA expostos
// ao client. Os dados de portal (siteUrl, source) agora derivam do tenant ativo
// — ver tenant.ts. Quando o LaikPropertyGateway (P3) substituir a Kenlo, este
// arquivo passa a ser apenas o fallback legado.

import { getTenantConfig } from '@/infra/config/tenant'

const tenant = getTenantConfig()

export const kenloConfig = {
  // === API de Imóveis (Open API) ===
  properties: {
    baseUrl: process.env.KENLO_OPEN_API_URL || 'https://kenlo-open-api-stg.kenlo.io',
    apiKey: process.env.KENLO_API_KEY || '',
    channelIntegrationId: Number(process.env.KENLO_CHANNEL_INTEGRATION_ID) || 0,
    // agencyId agora vem do tenant ativo (com fallback para a env legada)
    agencyId: tenant.agencyId || process.env.KENLO_AGENCY_ID || '',
  },

  // === API de Leads ===
  leads: {
    baseUrl: process.env.KENLO_LEADS_API_URL || 'http://leads.ingaia.com.br',
    token: process.env.KENLO_LEADS_TOKEN || '',
  },

  // === API Complements ===
  complements: {
    baseUrl: process.env.KENLO_COMPLEMENTS_API_URL || 'https://imob-leads-complements-api-stg.kenlo.io',
  },

  // === Portal (derivado do tenant ativo) ===
  portal: {
    siteUrl: tenant.siteUrl,
    source: tenant.leadSource,
  },
} as const

// Validação em runtime (server-side only)
export function validateKenloConfig(): { valid: boolean; missing: string[] } {
  const missing: string[] = []

  if (!kenloConfig.properties.apiKey) missing.push('KENLO_API_KEY')
  if (!kenloConfig.properties.channelIntegrationId) missing.push('KENLO_CHANNEL_INTEGRATION_ID')
  if (!kenloConfig.properties.agencyId) missing.push('KENLO_AGENCY_ID')
  if (!kenloConfig.leads.token) missing.push('KENLO_LEADS_TOKEN')

  return { valid: missing.length === 0, missing }
}
