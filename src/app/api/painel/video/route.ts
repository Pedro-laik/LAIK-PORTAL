import { presignPutUrl, publicUrlFor, r2Configured } from '@/lib/r2'
import { type NextRequest, NextResponse } from 'next/server'

/**
 * BFF do painel — ASSINA o upload de vídeo. Não recebe o arquivo: devolve uma
 * URL temporária pro navegador enviar o vídeo DIRETO pro R2.
 *
 * Por que é diferente de /api/painel/upload (fotos): lá o arquivo passa pelo
 * servidor e é carregado inteiro em memória. Isso não escala pra vídeo — o Cloud
 * Run recusa request acima de ~32MB e a instância tem 1Gi de RAM. Aqui os bytes
 * nunca tocam o nosso servidor.
 *
 * Fluxo:
 *   1. painel  POST /api/painel/video { nome, contentType, tamanho }
 *   2. resposta { uploadUrl, publicUrl }
 *   3. painel  PUT uploadUrl (com o MESMO Content-Type) → R2
 *   4. painel  salva publicUrl no imóvel (PUT /api/painel/catalogo)
 *
 * Auth por PAINEL_SENHA, igual às outras rotas do painel.
 */
/**
 * 100MB. Escolhido assim: em 1080p comprimido (~2-3 Mbps) isso dá 4 a 7 minutos,
 * de sobra pra um tour de imóvel. O teto anterior (200MB) era pior nos dois
 * extremos — não cabia 1 minuto de vídeo CRU de celular (iPhone 4K faz ~350MB/min,
 * então o sujeito batia no limite de qualquer jeito) e, comprimido, liberava
 * vídeo de 13 minutos que ninguém assiste e que pesa no 4G do cliente.
 * O limite baixo empurra pra compressão, que é o que de fato melhora o
 * carregamento pra quem visita o site.
 */
const MAX_BYTES = 100 * 1024 * 1024
const OK_TYPES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime', // .mov (iPhone)
])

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

/** Slug seguro pra key do R2 (sem acento/espaço/caractere estranho). */
function safeName(name: string): string {
  const dot = name.lastIndexOf('.')
  const base = (dot > 0 ? name.slice(0, dot) : name)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
    .slice(0, 60)
  const ext = (dot > 0 ? name.slice(dot + 1) : 'mp4')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toLowerCase()
  return `${base || 'video'}.${ext || 'mp4'}`
}

export async function POST(request: NextRequest) {
  const denied = checkAuth(request)
  if (denied) return denied

  if (!r2Configured()) {
    return NextResponse.json(
      { error: 'R2 não configurado (faltam as env vars R2_*).' },
      { status: 503 },
    )
  }

  let body: { nome?: unknown; contentType?: unknown; tamanho?: unknown; pasta?: unknown }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'json inválido' }, { status: 400 })
  }

  const contentType = typeof body.contentType === 'string' ? body.contentType : ''
  if (!OK_TYPES.has(contentType)) {
    return NextResponse.json(
      { error: `formato não suportado: ${contentType || 'desconhecido'}. Use MP4, WebM ou MOV.` },
      { status: 400 },
    )
  }

  // O tamanho é informado pelo navegador e serve pra barrar cedo (UX) — a trava
  // dura é o CORS + a expiração curta da URL. Um cliente malicioso poderia mentir
  // aqui, mas só conseguiria subir no prefixo assinado, com a senha do painel.
  const tamanho = Number(body.tamanho)
  if (!Number.isFinite(tamanho) || tamanho <= 0) {
    return NextResponse.json({ error: 'tamanho inválido' }, { status: 400 })
  }
  if (tamanho > MAX_BYTES) {
    const mb = Math.round(tamanho / 1024 / 1024)
    return NextResponse.json(
      {
        error: `vídeo de ${mb}MB excede o limite de 100MB. Comprima antes de subir (1080p costuma resolver; vídeo direto do celular é grande demais).`,
      },
      { status: 400 },
    )
  }

  const nome = typeof body.nome === 'string' && body.nome ? body.nome : 'video.mp4'
  const pasta =
    typeof body.pasta === 'string'
      ? body.pasta.replace(/[^a-zA-Z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80)
      : ''

  const stamp = Date.now().toString(36)
  const rand = Math.random().toString(36).slice(2, 8)
  const key = `videos/${pasta || 'geral'}/${stamp}-${rand}-${safeName(nome)}`

  try {
    const uploadUrl = await presignPutUrl(key, contentType)
    return NextResponse.json({
      uploadUrl,
      publicUrl: publicUrlFor(key),
      contentType,
      // Minutos de validade — o painel avisa se o upload demorar demais.
      expiraEmSegundos: 900,
    })
  } catch (error) {
    console.error('[API /painel/video] falha ao assinar', error)
    return NextResponse.json({ error: 'falha_ao_assinar' }, { status: 502 })
  }
}
