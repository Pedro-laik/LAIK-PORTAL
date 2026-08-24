import { upsertProjectImages } from '@/infra/gateways/AbyaraImageGateway'
import { type NextRequest, NextResponse } from 'next/server'

/**
 * BFF do painel — registra fotos reais de um empreendimento no banco de imagens
 * (`ABY-SITE.imoveis`, lido por AbyaraImageGateway pra casar foto por nome).
 * Uso: empreendimentos que já existem na planilha mas ficam escondidos no site
 * por falta de foto (ONLY_WITH_IMAGES) — fotos extraídas do booking/PDF do
 * incorporador, sobem pro R2 via /api/painel/upload, e entram aqui.
 *
 * Body: { projeto: string, pasta: string, imagens: string[] (URLs do R2) }
 * `pasta` decide a pontuação de uso (ver imageScore em AbyaraImageGateway):
 * "Fachada" (melhor, vira capa), "Perspectiva"/"Imagens Finais" (renders de
 * amenidade), "Imagens" (genérico). NUNCA usar algo com "apresenta" — cai na
 * lista de bloqueio (marketing/apresentação) e a foto é ignorada.
 */
const MAX_IMAGENS = 30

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

export async function POST(request: NextRequest) {
  const denied = checkAuth(request)
  if (denied) return denied

  let body: Record<string, unknown>
  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 })
  }

  const projeto = typeof body.projeto === 'string' ? body.projeto.trim() : ''
  const pasta = typeof body.pasta === 'string' ? body.pasta.trim() : ''
  const imagens = Array.isArray(body.imagens)
    ? body.imagens.filter((x): x is string => typeof x === 'string').slice(0, MAX_IMAGENS)
    : []

  if (!projeto || !pasta || imagens.length === 0) {
    return NextResponse.json(
      { error: 'projeto, pasta e imagens (lista não-vazia) são obrigatórios' },
      { status: 400 },
    )
  }

  try {
    await upsertProjectImages(projeto, pasta, imagens)
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'indisponivel' }, { status: 502 })
  }
}
