import { invalidateContentCache } from '@/infra/gateways/AbyaraContentGateway'
import { MONGO_DB, getMongoClient } from '@/lib/mongodb'
import { type NextRequest, NextResponse } from 'next/server'

/**
 * BFF do painel admin — lista e EDITA o conteúdo editorial dos empreendimentos
 * (coleção `ABY-SITE.conteudo`, a mesma que o site lê). Só edição de docs
 * existentes: sem criar nem apagar (add-only; empreendimentos nascem no SDR).
 *
 * Auth: `Authorization: Bearer <PAINEL_SENHA>` (env server-side). Sem a env o
 * painel fica somente-demonstração (503). A senha nunca vai pro bundle.
 */
const DB = MONGO_DB
const COLLECTION = 'conteudo'

// Limites de tamanho (o destaqueTexto curto é pedido do negócio: banner enxuto).
const MAX_DESTAQUE_TEXTO = 80
const MAX_DESTAQUE_PRECO = 40
const MAX_DESCRICAO = 6000
const MAX_CARACTERISTICAS = 80
const MAX_CARACTERISTICA_LEN = 80

function checkAuth(request: NextRequest): NextResponse | null {
  const senha = process.env.PAINEL_SENHA
  if (!senha) {
    return NextResponse.json(
      { error: 'painel_nao_configurado' },
      { status: 503 },
    )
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
    const client = await getMongoClient()
    const docs = await client
      .db(DB)
      .collection(COLLECTION)
      .find(
        {},
        {
          projection: {
            _id: 0,
            nome: 1,
            descricao: 1,
            caracteristicas: 1,
            caracteristicasImovel: 1,
            capaUrl: 1,
            video: 1,
            destaquePreco: 1,
            destaqueTexto: 1,
          },
          sort: { nome: 1 },
        },
      )
      .toArray()

    const asStrings = (v: unknown): string[] =>
      Array.isArray(v)
        ? v.filter((x): x is string => typeof x === 'string')
        : []
    const items = docs
      .filter((d) => typeof d.nome === 'string' && d.nome)
      .map((d) => ({
        nome: String(d.nome),
        descricao: String(d.descricao ?? ''),
        caracteristicas: asStrings(d.caracteristicas),
        caracteristicasImovel: asStrings(d.caracteristicasImovel),
        capaUrl: String(d.capaUrl ?? ''),
        video: String(d.video ?? ''),
        destaquePreco: String(d.destaquePreco ?? ''),
        destaqueTexto: String(d.destaqueTexto ?? ''),
      }))
    return NextResponse.json({ items })
  } catch {
    return NextResponse.json({ error: 'mongo_indisponivel' }, { status: 502 })
  }
}

function cleanList(v: unknown): string[] | null {
  if (!Array.isArray(v)) return null
  const out: string[] = []
  for (const item of v) {
    if (typeof item !== 'string') return null
    const t = item.trim()
    if (!t || t.length > MAX_CARACTERISTICA_LEN) return null
    if (!out.some((x) => x.toLowerCase() === t.toLowerCase())) out.push(t)
  }
  return out.length <= MAX_CARACTERISTICAS ? out : null
}

export async function PUT(request: NextRequest) {
  const denied = checkAuth(request)
  if (denied) return denied

  let body: Record<string, unknown>
  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 })
  }

  const nome = typeof body.nome === 'string' ? body.nome.trim() : ''
  if (!nome) {
    return NextResponse.json({ error: 'nome obrigatório' }, { status: 400 })
  }

  const $set: Record<string, unknown> = {}
  if ('descricao' in body) {
    if (
      typeof body.descricao !== 'string' ||
      body.descricao.length > MAX_DESCRICAO
    )
      return NextResponse.json({ error: 'descricao inválida' }, { status: 400 })
    $set.descricao = body.descricao.trim()
  }
  if ('caracteristicas' in body) {
    const list = cleanList(body.caracteristicas)
    if (!list && body.caracteristicas !== null)
      return NextResponse.json(
        { error: 'caracteristicas inválidas' },
        { status: 400 },
      )
    $set.caracteristicas = list ?? []
  }
  if ('caracteristicasImovel' in body) {
    const list = cleanList(body.caracteristicasImovel)
    if (!list && body.caracteristicasImovel !== null)
      return NextResponse.json(
        { error: 'caracteristicasImovel inválidas' },
        { status: 400 },
      )
    $set.caracteristicasImovel = list ?? []
  }
  if ('capaUrl' in body) {
    // URL da foto de capa (ou string vazia pra voltar ao automático).
    if (typeof body.capaUrl !== 'string' || body.capaUrl.length > 500)
      return NextResponse.json({ error: 'capaUrl inválida' }, { status: 400 })
    $set.capaUrl = body.capaUrl.trim()
  }
  if ('video' in body) {
    // URL do vídeo no R2 (ou string vazia pra remover). Só http(s): este valor
    // vira o `src` de um <video>, então não pode aceitar `javascript:`.
    if (typeof body.video !== 'string' || body.video.length > 500)
      return NextResponse.json({ error: 'video inválido' }, { status: 400 })
    const v = body.video.trim()
    if (v !== '' && !/^https?:\/\//i.test(v))
      return NextResponse.json(
        { error: 'video deve ser uma URL http(s)' },
        { status: 400 },
      )
    $set.video = v
  }
  if ('destaquePreco' in body) {
    if (
      typeof body.destaquePreco !== 'string' ||
      body.destaquePreco.length > MAX_DESTAQUE_PRECO
    )
      return NextResponse.json(
        { error: `destaquePreco máx. ${MAX_DESTAQUE_PRECO} caracteres` },
        { status: 400 },
      )
    $set.destaquePreco = body.destaquePreco.trim()
  }
  if ('destaqueTexto' in body) {
    if (
      typeof body.destaqueTexto !== 'string' ||
      body.destaqueTexto.length > MAX_DESTAQUE_TEXTO
    )
      return NextResponse.json(
        { error: `destaqueTexto máx. ${MAX_DESTAQUE_TEXTO} caracteres` },
        { status: 400 },
      )
    $set.destaqueTexto = body.destaqueTexto.trim()
  }

  if (Object.keys($set).length === 0) {
    return NextResponse.json({ error: 'nada para salvar' }, { status: 400 })
  }
  // Atribuição da escrita (quem/quando/por onde) — auditável no doc.
  $set.editadoEm = new Date().toISOString()
  $set.editadoVia = 'painel'

  try {
    const client = await getMongoClient()
    const result = await client
      .db(DB)
      .collection(COLLECTION)
      .updateOne({ nome }, { $set })
    if (result.matchedCount === 0) {
      return NextResponse.json(
        { error: 'empreendimento não encontrado' },
        { status: 404 },
      )
    }
    invalidateContentCache() // muda no site na hora, sem esperar o TTL
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'mongo_indisponivel' }, { status: 502 })
  }
}
