import type { PropertyGateway } from '@/domain/gateways'
import type {
  IProperty,
  IPropertySearchParams,
  IPropertySearchResult,
} from '@/domain/models'
import { campanhaRank } from '@/infra/config/abyaraCampanha'
import {
  matchesCategory,
  matchesStage,
  parseEntregaDate,
  stageRank,
} from '@/infra/config/abyaraCategory'
import {
  type AbyaraSheetProperty,
  convertAbyaraProperties,
  slugifyName,
} from '@/infra/converters/AbyaraPropertyConverter'
import {
  type EmpreendimentoContent,
  getContentForNames,
} from '@/infra/gateways/AbyaraContentGateway'
import {
  getImagesForNames,
  getPlantasForNames,
} from '@/infra/gateways/AbyaraImageGateway'
import {
  getTypologyPlantLinks,
  typologyPlantKey,
} from '@/infra/gateways/AbyaraPlantTypologyGateway'
import {
  getSiteEmpProperty,
  getSiteOnlyProperties,
} from '@/infra/gateways/AbyaraSiteEmpGateway'

/**
 * Esconder da listagem os empreendimentos sem foto de prédio no ABY-SITE.
 *
 * DESLIGADO em 04/08/2026 (pedido Abyara — Ygor: "ver se TODOS os imóveis estão
 * no site... caso falte alguma imagem, subir com imagem provisória genérica").
 * Agora o catálogo aparece inteiro: quem tem foto real mostra a foto, quem não
 * tem cai no placeholder de marca ("Foto em breve") — e não na fachada de outro
 * empreendimento, como acontecia com o pool genérico.
 *
 * Em 04/08/2026, 105 dos 107 empreendimentos da carteira têm foto real; os 2 sem
 * foto (Sarutaiá 45 e Viva Benx Vila Leopoldina III) estão bloqueados no
 * incorporador — material da ARTZ e link do Benx quebrado.
 */
const ONLY_WITH_IMAGES = false

export interface AbyaraGatewayConfig {
  /** SDR_LAIK Cloud Run base URL that exposes /site/properties/* */
  baseUrl: string
  /** Bearer token (SITE_API_KEY in SDR_LAIK). Server-side secret. */
  apiKey: string
  domain?: string
}

interface SearchResponse {
  code: number
  total: number
  page: number
  totalPages: number
  data: AbyaraSheetProperty[]
}

/** Normaliza texto p/ busca: minúsculo, sem acento, trim. */
function normalizeText(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .trim()
}

/**
 * Regra de visibilidade (coluna M "Abyara/Parceria", campo `origem`): o site mostra
 * SÓ a carteira própria Abyara. Whitelist — linha com M vazio também NÃO aparece
 * (decisão do Pedro).
 */
function isAbyara(row: AbyaraSheetProperty): boolean {
  return normalizeText(row.origem || '') === 'abyara'
}

/**
 * A whitelist só entra em vigor quando o SDR realmente entrega a coluna M. Enquanto
 * ele não expõe `origem` (campo vazio em tudo), NÃO filtramos — senão o site zeraria
 * caso subisse antes do deploy do SDR. Transição segura em qualquer ordem.
 */
function hasOrigemData(rows: AbyaraSheetProperty[]): boolean {
  return rows.some((r) => !!r.origem?.trim())
}

function isBlockedLancamentosProperty(
  property: Pick<IProperty, 'id' | 'title'>,
): boolean {
  return normalizeText(`${property.id} ${property.title}`).includes('nurban')
}

interface ByNameResponse {
  code: number
  exact?: AbyaraSheetProperty | null
  typologies?: AbyaraSheetProperty[]
  similar?: AbyaraSheetProperty[]
}

/**
 * Abyara property gateway. It consumes SDR_LAIK, the same sheet-backed search
 * used by Gaby. This class must stay server-side because it uses a secret key.
 */
export class AbyaraPropertyGateway implements PropertyGateway {
  constructor(private readonly config: AbyaraGatewayConfig) {}

  private async post<T>(path: string, body: unknown): Promise<T> {
    const res = await fetch(`${this.config.baseUrl}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.config.apiKey}`,
      },
      body: JSON.stringify(body),
    })

    if (!res.ok) {
      throw new Error(`AbyaraPropertyGateway ${path} -> HTTP ${res.status}`)
    }

    return res.json() as Promise<T>
  }

  async searchProperties(
    params: IPropertySearchParams,
  ): Promise<IPropertySearchResult> {
    const { filters, page, perPage } = params

    if (filters.purpose && filters.purpose !== 'comprar') {
      return {
        properties: [],
        total: 0,
        page,
        totalPages: 1,
      }
    }

    // Dedup é POR EMPREENDIMENTO e acontece aqui no cliente, então precisamos do
    // conjunto COMPLETO de linhas que casam (a planilha tem ~1400 typologies). Pedir
    // pouco trunca o catálogo e quebra filtro/paginação. O SDR agora aceita esse teto.
    const fetchLimit = 5000
    const body = {
      // Bairro NÃO vai mais pro SDR: o filtro de bairro de lá é por região (Zona
      // Sul etc.) e devolvia ~400 imóveis pra "Moema". Filtramos bairro, cidade e
      // texto livre client-side (preciso) sobre o catálogo completo já carregado.
      neighborhood: null,
      bedrooms: filters.bedrooms ?? null,
      minBudget: filters.minPrice ?? null,
      maxBudget: filters.maxPrice ?? null,
      // Vagas: o SDR filtra "a partir de N" (e exclui lançamento sem vaga). Mandar
      // o filtro do usuário (filters.parking) — antes não era enviado, por isso
      // apareciam unidades de 1 vaga com "2 vagas" marcado.
      minVagas: filters.parking ?? null,
      page: 1,
      limit: fetchLimit,
    }

    const resp = await this.post<SearchResponse>(
      '/site/properties/search',
      body,
    )
    // Só carteira Abyara (coluna M) ANTES de converter/dedup — contagem/paginação
    // corretas. Só filtra quando o SDR já entrega `origem` (senão não zera o site).
    const source = resp.data || []
    const rawRows = hasOrigemData(source) ? source.filter(isAbyara) : source
    // Converte sem imagens aqui (fallback pool); as fotos reais são anexadas abaixo.
    const fromSheet = convertAbyaraProperties(rawRows, [])

    // Merge ADITIVO dos empreendimentos criados no painel (só-site). Coleção vazia
    // → fromSheet inalterado → catálogo idêntico. Fail-open (nunca derruba a busca).
    const siteOnly = await getSiteOnlyProperties().catch(() => [] as IProperty[])
    const siteOnlyIds = new Set(siteOnly.map((p) => p.id))
    const all = (siteOnly.length ? [...siteOnly, ...fromSheet] : fromSheet).filter(
      (p) => !isBlockedLancamentosProperty(p),
    )

    // Filtros client-side (SDR não suporta todos com precisão): categoria, bairro,
    // cidade, texto livre.
    let deduped = filters.category
      ? all.filter((p) => matchesCategory(p, filters.category))
      : all
    // Estágio (aba da home): corte fino dentro de lançamentos.
    if (filters.stage) {
      deduped = deduped.filter((p) => matchesStage(p, filters.stage))
    }
    if (filters.deliveryYear) {
      deduped = deduped.filter(
        (p) => parseEntregaDate(p.entrega)?.year === filters.deliveryYear,
      )
    }
    if (filters.neighborhood) {
      const n = normalizeText(filters.neighborhood)
      deduped = deduped.filter((p) =>
        normalizeText(p.neighborhood || '').includes(n),
      )
    }
    if (filters.city) {
      const cityLower = filters.city.toLowerCase()
      deduped = deduped.filter((p) => p.city.toLowerCase().includes(cityLower))
    }
    if (filters.query) {
      const q = normalizeText(filters.query)
      deduped = deduped.filter((p) =>
        [p.title, p.neighborhood, p.address].some((f) =>
          normalizeText(f || '').includes(q),
        ),
      )
    }

    // Fotos reais (ABY-SITE) por nome. Anexa às que casam; e, no modo
    // ONLY_WITH_IMAGES, mantém SÓ as que têm foto de prédio real.
    const imgMap = await getImagesForNames(deduped.map((p) => p.title)).catch(
      () => new Map<string, string[]>(),
    )
    for (const p of deduped) {
      const imgs = imgMap.get(p.title)
      if (imgs?.length) {
        p.image = imgs[0]
        p.images = imgs
      }
    }

    // Conteúdo editorial (descrição + características) por nome. Casa EXATO pelo
    // title (= `name` do SDR). O `descricao` do SDR costuma ser lixo de categoria
    // ("Econômico", "Breve lançamento"), então o conteudo curado TEM PRIORIDADE
    // quando existe; o mesmo p/ características (o SDR nunca traz).
    const contentMap = await getContentForNames(
      deduped.map((p) => p.title),
    ).catch(() => new Map<string, EmpreendimentoContent>())
    for (const p of deduped) {
      const c = contentMap.get(p.title)
      if (!c) continue
      if (c.descricao) p.description = c.descricao
      if (c.caracteristicas.length) p.amenities = c.caracteristicas
      if (c.caracteristicasImovel.length)
        p.unitFeatures = c.caracteristicasImovel
      // Capa escolhida no painel ganha do imageScore (pedido Ygor 04/08/2026).
      // Só troca a CAPA: a galeria segue completa, e a foto escolhida entra na
      // frente dela em vez de sumir do meio.
      if (c.capaUrl) {
        p.image = c.capaUrl
        p.images = [c.capaUrl, ...(p.images ?? []).filter((u) => u !== c.capaUrl)]
      }
      if (c.video) p.video = c.video
      if (c.destaquePreco) p.destaquePreco = c.destaquePreco
      if (c.destaqueTexto) p.destaqueTexto = c.destaqueTexto
      if (typeof c.lat === 'number' && typeof c.lng === 'number') {
        p.latitude = c.lat
        p.longitude = c.lng
      }
    }
    // Se o Mongo respondeu (tem mapa) e o modo está ligado, filtra. Se o Mongo
    // caiu (mapa vazio), NÃO filtra — não zera o site por falha de infra.
    const visible =
      ONLY_WITH_IMAGES && imgMap.size > 0
        ? deduped.filter((p) => siteOnlyIds.has(p.id) || imgMap.has(p.title))
        : deduped

    // Ordenação. Padrão (relevance/newest): EM CAMPANHA primeiro (pedido do time
    // 10/ago — o que tem roleta no Sigavi é o que precisa vender), depois o
    // estágio (Breve Lançamento → Lançamento → Em obras → Pronto).
    // price_asc/desc = por preço puro. sort é estável → dentro do mesmo par
    // (campanha, estágio) mantém a ordem da planilha.
    const priceNum = (p: IProperty) => {
      const n = Number(String(p.salePrice || '').replace(/[^\d]/g, ''))
      return Number.isFinite(n) && n > 0 ? n : Number.POSITIVE_INFINITY
    }
    const sortBy = params.sortBy ?? 'relevance'
    if (sortBy === 'price_asc')
      visible.sort((a, b) => priceNum(a) - priceNum(b))
    else if (sortBy === 'price_desc')
      visible.sort((a, b) => priceNum(b) - priceNum(a))
    else
      visible.sort(
        (a, b) =>
          campanhaRank(a) - campanhaRank(b) || stageRank(a) - stageRank(b),
      )

    const start = (page - 1) * perPage
    const properties = visible.slice(start, start + perPage)

    return {
      properties,
      total: visible.length,
      page,
      totalPages: Math.max(1, Math.ceil(visible.length / perPage)),
    }
  }

  async getPropertyById(id: string): Promise<IProperty | null> {
    // Empreendimento criado no painel (só-site) tem prioridade — não está no SDR.
    const siteHit = await getSiteEmpProperty(id).catch(() => null)
    if (siteHit)
      return isBlockedLancamentosProperty(siteHit) ? null : siteHit

    const name = id.replace(/-/g, ' ')
    const resp = await this.post<ByNameResponse>('/site/properties/by-name', {
      name,
    })
    const found = resp.exact || resp.typologies?.[0] || null

    if (!found) return null
    // Não-Abyara não é acessível nem pela URL direta. Só bloqueia quando `origem`
    // está preenchido (transição segura enquanto o SDR não expõe a coluna M).
    if (found.origem?.trim() && !isAbyara(found)) return null

    // Anexa fotos reais (ABY-SITE) se o empreendimento tiver.
    const attachImages = async (p: IProperty): Promise<IProperty> => {
      const [imgMap, contentMap, plantaMap, typologyPlantLinks] =
        await Promise.all([
          getImagesForNames([p.title]).catch(() => null),
          getContentForNames([p.title]).catch(() => null),
          // Plantas só na ficha (getPropertyById) — a listagem não usa.
          getPlantasForNames([p.title]).catch(() => null),
          getTypologyPlantLinks(p.id),
        ])
      const imgs = imgMap?.get(p.title)
      if (imgs?.length) {
        p.image = imgs[0]
        p.images = imgs
      }
      const plantas = plantaMap?.get(p.title)
      if (plantas?.length) p.plantas = plantas
      if (p.typologies?.length && typologyPlantLinks.size > 0) {
        p.typologies = p.typologies.map((typology) => ({
          ...typology,
          plantaUrl:
            typologyPlantLinks.get(typologyPlantKey(typology)) ??
            typology.plantaUrl,
        }))
      }
      const c = contentMap?.get(p.title)
      if (c) {
        // conteudo curado tem prioridade sobre o descricao lixo do SDR
        if (c.descricao) p.description = c.descricao
        if (c.caracteristicas.length) p.amenities = c.caracteristicas
        if (c.caracteristicasImovel.length)
          p.unitFeatures = c.caracteristicasImovel
        // Capa escolhida no painel ganha do imageScore (pedido Ygor 04/08/2026).
          // Só troca a CAPA: a galeria segue completa, e a foto escolhida entra na
          // frente dela em vez de sumir do meio.
        if (c.capaUrl) {
          p.image = c.capaUrl
          p.images = [c.capaUrl, ...(p.images ?? []).filter((u) => u !== c.capaUrl)]
        }
        if (c.video) p.video = c.video
        if (c.destaquePreco) p.destaquePreco = c.destaquePreco
        if (c.destaqueTexto) p.destaqueTexto = c.destaqueTexto
        if (typeof c.lat === 'number' && typeof c.lng === 'number') {
          p.latitude = c.lat
          p.longitude = c.lng
        }
      }
      return p
    }

    const property = convertAbyaraProperties(
      [found, ...(resp.typologies || [])],
      [],
    )[0]
    if (isBlockedLancamentosProperty(property)) return null

    if (property.presentationUrl) return attachImages(property)

    const catalog = await this.post<SearchResponse>('/site/properties/search', {
      neighborhood: null,
      bedrooms: null,
      minBudget: null,
      maxBudget: null,
      page: 1,
      limit: 1000,
    })
    const matchingRows = (catalog.data || []).filter(
      (row) => slugifyName(row.name) === property.id,
    )

    const propertyWithTypologies = convertAbyaraProperties(
      [...matchingRows, found, ...(resp.typologies || [])],
      [],
    )[0]
    if (isBlockedLancamentosProperty(propertyWithTypologies)) return null

    return attachImages(propertyWithTypologies)
  }
}
