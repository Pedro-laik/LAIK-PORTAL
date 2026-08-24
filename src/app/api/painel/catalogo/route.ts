import { getTenantConfig } from '@/infra/config/tenant'
import {
  type CatalogAdminItem,
  createCatalogAdmin,
  deleteCatalogAdmin,
  getCatalogAdmin,
  listCatalogAdmin,
  setCatalogActive,
  updateCatalogAdmin,
} from '@/infra/gateways/ProntosCatalogGateway'
import { type NextRequest, NextResponse } from 'next/server'

/**
 * BFF do painel — CRUD do catálogo Prontos (`catalogo_imoveis_prontos`), 1 doc =
 * 1 imóvel (chave `reference`). Só faz sentido no tenant `prontos`; noutro tenant
 * responde 404. Auth idêntico às demais rotas do painel: Bearer PAINEL_SENHA.
 *
 * - GET  ?reference=X            → um imóvel (drawer de edição)
 * - GET  ?page&perPage&query&purpose&active → lista paginada
 * - POST {campos}               → cria (origem 'painel')
 * - PUT  {reference, ...campos} → edita
 * - PATCH {reference, active}   → liga/desliga no site
 * - DELETE ?reference=X         → apaga
 */
const MAX_DESCRICAO = 6000
const MAX_TITULO = 160
const MAX_CARACTERISTICAS = 120
const MAX_FOTOS = 40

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

function checkTenant(): NextResponse | null {
  if (getTenantConfig().tenant !== 'prontos') {
    return NextResponse.json(
      { error: 'rota_disponivel_apenas_no_tenant_prontos' },
      { status: 404 },
    )
  }
  return null
}

function guard(request: NextRequest): NextResponse | null {
  return checkTenant() || checkAuth(request)
}

const numOr = (v: unknown, min = 0): number => {
  const n = Number(v)
  return Number.isFinite(n) && n >= min ? n : 0
}

/** Extrai do body SÓ os campos editáveis, saneando tipos e limites. */
function sanitizePatch(body: Record<string, unknown>): Partial<CatalogAdminItem> {
  const p: Partial<CatalogAdminItem> = {}
  const setStr = (k: keyof CatalogAdminItem, max = 500) => {
    if (typeof body[k] === 'string') p[k] = (body[k] as string).slice(0, max) as never
  }
  const setNum = (k: keyof CatalogAdminItem) => {
    if (body[k] !== undefined) p[k] = numOr(body[k]) as never
  }
  setStr('titleSite', MAX_TITULO)
  setStr('type', 40)
  setStr('street', 300)
  setStr('complement', 120)
  setStr('neighborhood', 120)
  setStr('city', 120)
  setStr('state', 40)
  setStr('description', MAX_DESCRICAO)
  setStr('brokerName', 160)
  // Vídeo: só URL http(s) (ou string vazia, que significa "remover"). Evita
  // gravar `javascript:` ou caminho quebrado num campo que vira <video src>.
  if (typeof body.video === 'string') {
    const v = body.video.trim()
    if (v === '' || /^https?:\/\//i.test(v)) p.video = v.slice(0, 500)
  }
  setNum('salePrice')
  setNum('rentPrice')
  setNum('condoPrice')
  setNum('iptu')
  setNum('areaUseful')
  setNum('bedrooms')
  setNum('suites')
  setNum('bathrooms')
  setNum('garages')
  if (typeof body.active === 'boolean') p.active = body.active
  if (Array.isArray(body.characteristics)) {
    p.characteristics = body.characteristics
      .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
      .map((x) => x.trim().slice(0, 120))
      .slice(0, MAX_CARACTERISTICAS)
  }
  if (Array.isArray(body.fotos)) {
    p.fotos = body.fotos
      .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
      .slice(0, MAX_FOTOS)
  }
  return p
}

export async function GET(request: NextRequest) {
  const denied = guard(request)
  if (denied) return denied
  try {
    const { searchParams } = new URL(request.url)
    const reference = searchParams.get('reference')
    if (reference) {
      const item = await getCatalogAdmin(reference)
      if (!item) return NextResponse.json({ error: 'nao_encontrado' }, { status: 404 })
      return NextResponse.json(item)
    }
    const activeParam = searchParams.get('active')
    const result = await listCatalogAdmin({
      page: Number(searchParams.get('page')) || 1,
      perPage: Math.min(Number(searchParams.get('perPage')) || 20, 60),
      query: searchParams.get('query') || undefined,
      purpose: searchParams.get('purpose') || undefined,
      active:
        activeParam === 'true' ? true : activeParam === 'false' ? false : undefined,
    })
    return NextResponse.json(result)
  } catch (error) {
    console.error('[API /painel/catalogo GET]', error)
    return NextResponse.json({ error: 'erro_ao_listar' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const denied = guard(request)
  if (denied) return denied
  try {
    const body = (await request.json()) as Record<string, unknown>
    const patch = sanitizePatch(body)
    if (!patch.titleSite && !patch.type) {
      return NextResponse.json(
        { error: 'informe ao menos titulo ou tipo' },
        { status: 400 },
      )
    }
    const created = await createCatalogAdmin(patch)
    return NextResponse.json(created, { status: 201 })
  } catch (error) {
    console.error('[API /painel/catalogo POST]', error)
    return NextResponse.json({ error: 'erro_ao_criar' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  const denied = guard(request)
  if (denied) return denied
  try {
    const body = (await request.json()) as Record<string, unknown>
    const reference = typeof body.reference === 'string' ? body.reference : ''
    if (!reference) {
      return NextResponse.json({ error: 'reference obrigatório' }, { status: 400 })
    }
    const updated = await updateCatalogAdmin(reference, sanitizePatch(body))
    if (!updated) return NextResponse.json({ error: 'nao_encontrado' }, { status: 404 })
    return NextResponse.json(updated)
  } catch (error) {
    console.error('[API /painel/catalogo PUT]', error)
    return NextResponse.json({ error: 'erro_ao_editar' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  const denied = guard(request)
  if (denied) return denied
  try {
    const body = (await request.json()) as Record<string, unknown>
    const reference = typeof body.reference === 'string' ? body.reference : ''
    if (!reference || typeof body.active !== 'boolean') {
      return NextResponse.json(
        { error: 'reference e active (boolean) obrigatórios' },
        { status: 400 },
      )
    }
    const ok = await setCatalogActive(reference, body.active)
    if (!ok) return NextResponse.json({ error: 'nao_encontrado' }, { status: 404 })
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('[API /painel/catalogo PATCH]', error)
    return NextResponse.json({ error: 'erro_ao_alterar' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  const denied = guard(request)
  if (denied) return denied
  try {
    const { searchParams } = new URL(request.url)
    const reference = searchParams.get('reference') || ''
    if (!reference) {
      return NextResponse.json({ error: 'reference obrigatório' }, { status: 400 })
    }
    const ok = await deleteCatalogAdmin(reference)
    if (!ok) return NextResponse.json({ error: 'nao_encontrado' }, { status: 404 })
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('[API /painel/catalogo DELETE]', error)
    return NextResponse.json({ error: 'erro_ao_apagar' }, { status: 500 })
  }
}
