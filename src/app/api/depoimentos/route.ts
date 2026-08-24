import { getTestimonials } from '@/infra/gateways/AbyaraTestimonialsGateway'
import { NextResponse } from 'next/server'

/**
 * GET /api/depoimentos — depoimentos da home, público (é conteúdo exibido no
 * site; não há segredo nem PII além do que a própria pessoa autorizou publicar).
 * A escrita fica no /api/painel/depoimentos, com senha.
 *
 * Lista vazia = a home não mostra a seção.
 */
export async function GET() {
  return NextResponse.json({ items: await getTestimonials() })
}
