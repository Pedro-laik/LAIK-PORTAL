import { NextRequest, NextResponse } from 'next/server'
import { makePropertyGateway } from '@/main/factories/infra/gateways'

/**
 * GET /api/properties/:id
 *
 * Retorna os detalhes de um imóvel específico.
 * Usa a API Kenlo se configurada, senão Mock.
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    if (!id) {
      return NextResponse.json(
        { error: 'ID do imóvel é obrigatório' },
        { status: 400 }
      )
    }

    const gateway = makePropertyGateway()

    const property = await gateway.getPropertyById(id)

    if (!property) {
      return NextResponse.json(
        { error: 'Imóvel não encontrado' },
        { status: 404 }
      )
    }

    return NextResponse.json(property, {
      headers: {
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
      },
    })
  } catch (error) {
    console.error('[API /properties/:id] Error:', error)
    return NextResponse.json(
      { error: 'Erro interno ao buscar imóvel' },
      { status: 500 }
    )
  }
}
