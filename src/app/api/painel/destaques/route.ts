import { getFeatured, setFeatured } from '@/infra/gateways/AbyaraFeaturedGateway'
import { type NextRequest, NextResponse } from 'next/server'

/**
 * BFF do painel — lê e grava os destaques da home (carrossel). Auth por
 * PAINEL_SENHA (igual às outras rotas do painel). O carrossel lê pelo
 * /api/featured (público); aqui é a escrita protegida.
 */
const MAX_ITEMS = 12
const MAX_CAPTION = 120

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
    return NextResponse.json({ items: await getFeatured() })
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

  if (!Array.isArray(body.items)) {
    return NextResponse.json({ error: 'items deve ser uma lista' }, { status: 400 })
  }
  if (body.items.length > MAX_ITEMS) {
    return NextResponse.json(
      { error: `máx. ${MAX_ITEMS} destaques` },
      { status: 400 },
    )
  }
  // Rejeita legenda longa demais (o slide tem espaço limitado).
  for (const it of body.items) {
    const cap = (it as { caption?: unknown })?.caption
    if (typeof cap === 'string' && cap.length > MAX_CAPTION) {
      return NextResponse.json(
        { error: `legenda máx. ${MAX_CAPTION} caracteres` },
        { status: 400 },
      )
    }
  }

  try {
    const items = await setFeatured(body.items)
    return NextResponse.json({ ok: true, items })
  } catch {
    return NextResponse.json({ error: 'indisponivel' }, { status: 502 })
  }
}
