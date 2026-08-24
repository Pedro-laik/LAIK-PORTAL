import { getImagesForNames } from '@/infra/gateways/AbyaraImageGateway'
import { type NextRequest, NextResponse } from 'next/server'

/**
 * BFF do painel — fotos reais de UM empreendimento, pra escolher qual vai no
 * slide do carrossel de destaques.
 *
 * POR QUE EXISTE (pedido do Ygor, 06/08/2026): "incluir a opção de alterar a
 * imagem dos banners (destaque) direto pelo menu Destaque no painel, porque hoje
 * precisa ir em Empreendimento > Editar > subir a imagem e alterar a imagem
 * principal". Sem isto, a aba Destaques não tem como mostrar as fotos existentes
 * — no tenant Prontos elas já vêm no catálogo (Kenlo), mas aqui vivem no Mongo
 * (`ABY-SITE.imoveis`) e são casadas por nome pelo AbyaraImageGateway.
 *
 * Sob demanda, um empreendimento por vez: pedir as fotos dos 107 de uma vez
 * seria um payload enorme pra mostrar 20 miniaturas de um único card aberto.
 *
 * GET /api/painel/fotos?nome=Artz%20Itaim  ->  { fotos: string[] }
 * A ordem é a do gateway (capa primeiro), a mesma que o site usa.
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

  const nome = request.nextUrl.searchParams.get('nome')?.trim()
  if (!nome) {
    return NextResponse.json({ error: 'nome é obrigatório' }, { status: 400 })
  }

  try {
    const mapa = await getImagesForNames([nome])
    // Sem foto no acervo devolve lista vazia, não erro: o painel some com a
    // grade e o carrossel segue usando a capa automática.
    return NextResponse.json({ fotos: mapa.get(nome) ?? [] })
  } catch {
    return NextResponse.json({ error: 'indisponivel' }, { status: 502 })
  }
}
