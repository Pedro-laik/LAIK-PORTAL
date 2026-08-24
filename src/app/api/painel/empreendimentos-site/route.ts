import { invalidateContentCache } from '@/infra/gateways/AbyaraContentGateway'
import {
  createSiteEmp,
  deleteSiteEmp,
  listSiteEmps,
  updateSiteEmp,
} from '@/infra/gateways/AbyaraSiteEmpGateway'
import { type NextRequest, NextResponse } from 'next/server'

/**
 * BFF do painel — empreendimentos criados DIRETO no site (coleção
 * `ABY-SITE.empreendimentos_site`). GET lista; POST cria; PUT edita (id
 * imutável); DELETE apaga. Auth PAINEL_SENHA. O catálogo do site mescla estes
 * de forma aditiva (AbyaraPropertyGateway).
 */
const MAX = { nome: 120, texto: 6000, campoCurto: 120, lista: 60, item: 80, fotos: 40 }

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

function strList(v: unknown, max: number, itemMax: number): string[] {
  if (!Array.isArray(v)) return []
  const out: string[] = []
  for (const x of v) {
    if (typeof x !== 'string') continue
    const t = x.trim()
    if (t && t.length <= itemMax && !out.includes(t)) out.push(t)
    if (out.length >= max) break
  }
  return out
}

/** Extrai e valida os campos do empreendimento a partir do body — usado por
 *  POST (criar) e PUT (editar), mesma forma nos dois. */
function parseEmpFields(body: Record<string, unknown>) {
  const nome = typeof body.nome === 'string' ? body.nome.trim() : ''
  if (!nome || nome.length > MAX.nome) return null
  const s = (k: string, max: number): string => {
    const v = body[k]
    return typeof v === 'string' ? v.trim().slice(0, max) : ''
  }
  return {
    nome,
    bairro: s('bairro', MAX.campoCurto),
    cidade: s('cidade', MAX.campoCurto) || 'São Paulo',
    zona: s('zona', MAX.campoCurto),
    incorporador: s('incorporador', MAX.campoCurto),
    endereco: s('endereco', MAX.campoCurto),
    tipo: s('tipo', MAX.campoCurto) || 'Apartamento',
    quartos: s('quartos', 20),
    area: s('area', 20),
    vagas: s('vagas', 20),
    preco: s('preco', 40),
    entrega: s('entrega', 40),
    descricao: s('descricao', MAX.texto),
    caracteristicas: strList(body.caracteristicas, MAX.lista, MAX.item),
    caracteristicasImovel: strList(body.caracteristicasImovel, MAX.lista, MAX.item),
    fotos: strList(body.fotos, MAX.fotos, 500),
  }
}

export async function GET(request: NextRequest) {
  const denied = checkAuth(request)
  if (denied) return denied
  try {
    return NextResponse.json({ items: await listSiteEmps() })
  } catch {
    return NextResponse.json({ error: 'indisponivel' }, { status: 502 })
  }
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

  const fields = parseEmpFields(body)
  if (!fields) {
    return NextResponse.json({ error: 'nome obrigatório' }, { status: 400 })
  }

  try {
    const emp = await createSiteEmp(fields)
    invalidateContentCache()
    return NextResponse.json({ ok: true, emp })
  } catch {
    return NextResponse.json({ error: 'indisponivel' }, { status: 502 })
  }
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

  const id = typeof body.id === 'string' ? body.id.trim() : ''
  if (!id) {
    return NextResponse.json({ error: 'id obrigatório' }, { status: 400 })
  }
  const fields = parseEmpFields(body)
  if (!fields) {
    return NextResponse.json({ error: 'nome obrigatório' }, { status: 400 })
  }

  try {
    const emp = await updateSiteEmp(id, fields)
    if (!emp) {
      return NextResponse.json({ error: 'não encontrado' }, { status: 404 })
    }
    return NextResponse.json({ ok: true, emp })
  } catch {
    return NextResponse.json({ error: 'indisponivel' }, { status: 502 })
  }
}

export async function DELETE(request: NextRequest) {
  const denied = checkAuth(request)
  if (denied) return denied

  const id = new URL(request.url).searchParams.get('id')?.trim()
  if (!id) {
    return NextResponse.json({ error: 'id obrigatório' }, { status: 400 })
  }

  try {
    const deleted = await deleteSiteEmp(id)
    if (!deleted) {
      return NextResponse.json({ error: 'não encontrado' }, { status: 404 })
    }
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'indisponivel' }, { status: 502 })
  }
}
