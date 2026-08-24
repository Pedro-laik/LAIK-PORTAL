import { getBanner } from '@/infra/gateways/AbyaraBannerGateway'
import { NextResponse } from 'next/server'

/**
 * GET /api/banner — banner da home, público (é arte de campanha exibida no site;
 * não há segredo nem PII). A escrita fica no /api/painel/banner, com senha.
 *
 * Devolve `null` quando não há banner cadastrado OU quando o interruptor está
 * desligado — a home simplesmente não renderiza nada nesse caso.
 */
export async function GET() {
  const banner = await getBanner()
  return NextResponse.json({ banner: banner?.ativo ? banner : null })
}
