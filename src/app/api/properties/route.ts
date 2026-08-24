import type {
  IPropertySearchParams,
  PropertyCategory,
  PropertyPurpose,
  PropertyStage,
  PropertyType,
} from '@/domain/models'
import { makePropertyGateway } from '@/main/factories/infra/gateways'
import { NextRequest, NextResponse } from 'next/server'

/**
 * GET /api/properties
 *
 * Busca de imóveis com filtros. Usa a API Kenlo se configurada,
 * senão cai para os dados mock.
 *
 * Query params:
 * - purpose: 'comprar' | 'alugar' | 'temporada'
 * - type: comma-separated property types
 * - city: nome da cidade
 * - neighborhood: nome do bairro
 * - minPrice, maxPrice: faixa de preço
 * - minArea, maxArea: faixa de área
 * - bedrooms, bathrooms, parking: mínimo
 * - amenities: comma-separated
 * - query: busca textual
 * - page: número da página (default 1)
 * - perPage: itens por página (default 20)
 * - sortBy: 'relevance' | 'price_asc' | 'price_desc' | 'newest'
 */
/** "breve,obras" -> ['breve','obras']; vazio -> undefined. */
function parseStages(raw: string | null): PropertyStage[] | undefined {
  const lista = (raw || '')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean) as PropertyStage[]
  return lista.length ? lista : undefined
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)

    const params: IPropertySearchParams = {
      filters: {
        purpose: (searchParams.get('purpose') as PropertyPurpose) || undefined,
        category:
          (searchParams.get('category') as PropertyCategory) || undefined,
        // `stage` pode vir com vários estágios separados por vírgula (uma aba que
        // junta breve+lançamento+obras). Um só continua funcionando.
        stage: parseStages(searchParams.get('stage')),
        region:
          (searchParams.get('region') as 'sao-paulo' | 'abc') || undefined,
        type: searchParams.get('type')
          ? (searchParams.get('type')!.split(',') as PropertyType[])
          : undefined,
        city: searchParams.get('city') || undefined,
        neighborhood: searchParams.get('neighborhood') || undefined,
        deliveryYear: searchParams.get('deliveryYear')
          ? Number(searchParams.get('deliveryYear'))
          : undefined,
        minPrice: searchParams.get('minPrice')
          ? Number(searchParams.get('minPrice'))
          : undefined,
        maxPrice: searchParams.get('maxPrice')
          ? Number(searchParams.get('maxPrice'))
          : undefined,
        minArea: searchParams.get('minArea')
          ? Number(searchParams.get('minArea'))
          : undefined,
        maxArea: searchParams.get('maxArea')
          ? Number(searchParams.get('maxArea'))
          : undefined,
        bedrooms: searchParams.get('bedrooms')
          ? Number(searchParams.get('bedrooms'))
          : undefined,
        bathrooms: searchParams.get('bathrooms')
          ? Number(searchParams.get('bathrooms'))
          : undefined,
        parking: searchParams.get('parking')
          ? Number(searchParams.get('parking'))
          : undefined,
        amenities: searchParams.get('amenities')
          ? searchParams.get('amenities')!.split(',')
          : undefined,
        query: searchParams.get('query') || undefined,
      },
      page: Number(searchParams.get('page')) || 1,
      perPage: Math.min(Number(searchParams.get('perPage')) || 20, 50), // Max 50
      sortBy:
        (searchParams.get('sortBy') as IPropertySearchParams['sortBy']) ||
        'relevance',
    }

    // Gateway resolvido por tenant (Kenlo real ou Mock) — ver makePropertyGateway
    const gateway = makePropertyGateway()

    const result = await gateway.searchProperties(params)

    return NextResponse.json(result, {
      headers: {
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
      },
    })
  } catch (error) {
    console.error('[API /properties] Error:', error)
    return NextResponse.json(
      { error: 'Erro interno ao buscar imóveis' },
      { status: 500 },
    )
  }
}
