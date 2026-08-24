import type { PropertyGateway } from '@/domain/gateways'
import { getTenantConfig } from '@/infra/config/tenant'
import { AbyaraPropertyGateway } from '@/infra/gateways/AbyaraPropertyGateway'
import { MockPropertyGateway } from '@/infra/gateways/MockPropertyGateway'
import { ProntosPropertyGateway } from '@/infra/gateways/ProntosPropertyGateway'

/**
 * Cria o gateway de imóveis do tenant ativo (Kenlo é LEGADO, fora do caminho).
 *
 * - abyara  → AbyaraPropertyGateway: dados reais da planilha via SDR_LAIK
 *   (mesma busca da Gaby). Server-side, usa SDR_SEARCH_URL + SDR_SEARCH_API_KEY.
 * - laik    → MESMO gateway do abyara: o portal Laik reusa o catálogo de
 *   lançamentos da Abyara em vez de ter fonte própria (decisão de produto). A
 *   marca e a assistente são da Laik; os imóveis são do cliente.
 * - prontos → ProntosPropertyGateway: catálogo migrado da Kenlo pro Mongo
 *   (`catalogo_imoveis_prontos`). Usa MONGODB_URI (mesmo padrão do resto do site).
 * - fallback (sem env / outros tenants) → Mock, pra não quebrar dev/build.
 */
export function makePropertyGateway(): PropertyGateway {
  const tenant = getTenantConfig()

  if (tenant.tenant === 'abyara' || tenant.tenant === 'laik') {
    const baseUrl = process.env.SDR_SEARCH_URL
    const apiKey = process.env.SDR_SEARCH_API_KEY
    if (baseUrl && apiKey) {
      return new AbyaraPropertyGateway({
        baseUrl,
        apiKey,
        domain: tenant.domain,
      })
    }
  }

  if (tenant.tenant === 'prontos') {
    if (process.env.MONGODB_URI) {
      return new ProntosPropertyGateway()
    }
  }

  return new MockPropertyGateway()
}
