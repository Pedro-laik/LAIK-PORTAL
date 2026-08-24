import {
  getTestimonials,
  setTestimonials,
} from '@/infra/gateways/AbyaraTestimonialsGateway'
import { type NextRequest, NextResponse } from 'next/server'

/**
 * BFF do painel — lê e grava os depoimentos da home. Auth por PAINEL_SENHA,
 * igual às demais rotas do painel.
 */
function checkAuth(request: NextRequest): NextResponse | null {
  const senha = process.env.PAINEL_SENHA
  if (!senha) {
    return NextResponse.json({ error: 'painel_nao_configurado' }, { status: 503 })
  }
  if (request.headers.get('authorization') !== `Bearer ${senha}`) {
    return NextResponse.json({ error: 'senha_incorreta' }, { status: 401 })
  }
  return null
}

export async function GET(request: NextRequest) {
  const denied = checkAuth(request)
  if (denied) return denied
  try {
    return NextResponse.json({ items: await getTestimonials() })
  } catch {
    return NextResponse.json({ error: 'indisponivel' }, { status: 502 })
  }
}

export async function PUT(request: NextRequest) {
  const denied = checkAuth(request)
  if (denied) return denied

  let body: { items?: unknown }
  try {
    body = (await request.json()) as { items?: unknown }
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 })
  }

  try {
    return NextResponse.json({ items: await setTestimonials(body.items) })
  } catch {
    return NextResponse.json({ error: 'falha_ao_salvar' }, { status: 502 })
  }
}
