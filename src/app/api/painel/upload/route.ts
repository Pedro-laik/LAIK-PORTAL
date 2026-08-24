import { r2Configured, uploadToR2 } from '@/lib/r2'
import { type NextRequest, NextResponse } from 'next/server'

/**
 * BFF do painel — upload de fotos pro R2. Auth por PAINEL_SENHA. Recebe
 * multipart/form-data (campo `files`, 1+ imagens) e devolve as URLs públicas.
 * Sem credencial R2 no server → 503 (o painel avisa que não está configurado).
 */
const MAX_BYTES = 10 * 1024 * 1024 // 10MB por arquivo
const OK_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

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
  const ext = (dot > 0 ? name.slice(dot + 1) : 'jpg')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toLowerCase()
  return `${base || 'foto'}.${ext || 'jpg'}`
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

  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return NextResponse.json({ error: 'form inválido' }, { status: 400 })
  }

  const files = form.getAll('files').filter((f): f is File => f instanceof File)
  if (files.length === 0) {
    return NextResponse.json({ error: 'nenhum arquivo' }, { status: 400 })
  }
  // Pasta opcional pra organizar (ex.: slug do empreendimento).
  const folderRaw = form.get('folder')
  const folder =
    typeof folderRaw === 'string'
      ? folderRaw.replace(/[^a-zA-Z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80)
      : ''

  const urls: string[] = []
  try {
    for (const file of files) {
      if (!OK_TYPES.has(file.type)) {
        return NextResponse.json(
          { error: `tipo não suportado: ${file.type || 'desconhecido'}` },
          { status: 400 },
        )
      }
      if (file.size > MAX_BYTES) {
        return NextResponse.json(
          { error: `arquivo acima de 10MB: ${file.name}` },
          { status: 400 },
        )
      }
      const bytes = new Uint8Array(await file.arrayBuffer())
      const stamp = Date.now().toString(36)
      const rand = Math.random().toString(36).slice(2, 8)
      const key = `painel/${folder || 'geral'}/${stamp}-${rand}-${safeName(file.name)}`
      urls.push(await uploadToR2(key, bytes, file.type))
    }
  } catch {
    return NextResponse.json({ error: 'falha no upload' }, { status: 502 })
  }

  return NextResponse.json({ urls })
}
