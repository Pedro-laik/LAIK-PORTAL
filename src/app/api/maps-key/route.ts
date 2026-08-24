import { NextResponse } from 'next/server'

/**
 * GET /api/maps-key
 *
 * Retorna a chave do Google Maps JavaScript API para o client.
 *
 * Por que via rota runtime (e não NEXT_PUBLIC_*)?
 * O build roda em Docker via `--source` (sem build-args), então variáveis
 * NEXT_PUBLIC_* não estariam disponíveis em build-time. Servir a key em
 * runtime resolve isso. A key é restrita por HTTP referrer no console do
 * Google, então é seguro entregá-la ao browser.
 *
 * NUNCA retornar GOOGLE_MAPS_SERVER_KEY aqui — essa é a key de geocoding
 * server-side, sem restrição de referrer.
 */
export async function GET() {
  return NextResponse.json({ key: process.env.GOOGLE_MAPS_JS_KEY || '' })
}
