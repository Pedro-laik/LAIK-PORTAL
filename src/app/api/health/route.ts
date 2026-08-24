import { NextResponse } from 'next/server'
import { validateKenloConfig } from '@/infra/config/kenlo'

/**
 * GET /api/health
 * Health check que verifica a configuração das APIs Kenlo.
 */
export async function GET() {
  const config = validateKenloConfig()

  return NextResponse.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    integrations: {
      kenloProperties: config.missing.includes('KENLO_API_KEY') ? 'not_configured' : 'configured',
      kenloLeads: config.missing.includes('KENLO_LEADS_TOKEN') ? 'not_configured' : 'configured',
    },
    ...(config.missing.length > 0 && {
      warnings: `Missing env vars: ${config.missing.join(', ')}`,
    }),
  })
}
