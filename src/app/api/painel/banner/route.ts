import { getBanner, setBanner } from '@/infra/gateways/AbyaraBannerGateway'
import { type NextRequest, NextResponse } from 'next/server'

/**
 * BFF do painel — lê e grava o banner da home. Auth por PAINEL_SENHA (igual às
 * outras rotas do painel). A home lê pelo /api/banner (público); aqui é a
 * escrita protegida.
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
    return NextResponse.json({ banner: await getBanner() })
  } catch {
    return NextResponse.json({ error: 'indisponivel' }, { status: 502 })
  }
}

export async function PUT(request: NextRequest) {
  const denied = checkAuth(request)
  if (denied) return denied

  let body: { banner?: unknown }
  try {
    body = (await request.json()) as { banner?: unknown }
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 })
  }

  try {
    // `banner: null` é válido e significa "tirar o banner do ar".
    return NextResponse.json({ banner: await setBanner(body.banner) })
  } catch {
    return NextResponse.json({ error: 'falha_ao_salvar' }, { status: 502 })
  }
}
