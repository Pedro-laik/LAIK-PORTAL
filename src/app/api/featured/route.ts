import { getFeatured } from '@/infra/gateways/AbyaraFeaturedGateway'
import { NextResponse } from 'next/server'

/**
 * GET /api/featured — público. Lista os empreendimentos em destaque na home
 * (slug + legenda), definidos no painel. O FeaturedCarousel lê daqui; se vier
 * vazio, o carrossel cai no fallback (primeiros do catálogo).
 */
export async function GET() {
  const items = await getFeatured()
  return NextResponse.json(
    { items },
    { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=300' } },
  )
}
