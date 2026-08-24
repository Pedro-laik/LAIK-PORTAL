export type PropertyPurpose = 'comprar' | 'alugar' | 'temporada'

/** Categoria Abyara: imóvel pronto (usado/entregue) vs lançamento (nunca habitado). */
export type PropertyCategory = 'prontos' | 'lancamentos'

/**
 * Estágio da obra (Abyara). Mais fino que `PropertyCategory`: 'breve',
 * 'lancamento' e 'obras' são todos `lancamentos`; 'pronto' == `prontos`.
 * O rótulo exibido no card vem de `stageLabel` (abyaraCategory).
 */
export type PropertyStage = 'breve' | 'lancamento' | 'obras' | 'pronto'

export type PropertyType =
  | 'casa'
  | 'apartamento'
  | 'cobertura'
  | 'terreno'
  | 'comercial'
  | 'rural'

/**
 * Uma tipologia (planta) do empreendimento — na planilha Abyara cada tipologia é
 * uma LINHA, e o site mostra um card por empreendimento. Guardar as linhas em vez
 * de achatá-las é o que permite dizer "25 a 40 m², 1 a 3 dorms" e listar as
 * plantas na ficha (pedido Abyara 04/08/2026 — Ygor).
 */
export interface IPropertyTypology {
  /** Rótulo da planilha (coluna `disposicao`): "Studio", "2 dorms + 1 suíte". */
  label: string
  area: number
  bedrooms: number
  parking: number
  /** Preço cru da planilha — pode vir texto ("Breve Lançamento") ou vazio. */
  price: string
  /** Valor do m² desta tipologia, quando a planilha traz. */
  valorM2?: string
  /** Imagem da planta. Curadoria (painel) — a planilha não traz. */
  plantaUrl?: string
}

export interface IProperty {
  id: string
  code: string
  title: string
  location: string
  address: string
  neighborhood: string
  city: string
  state: string
  image: string
  images: string[]
  /** URL do vídeo do imóvel no R2 (tour/apresentação). Vazio => sem vídeo.
   *  Sobe direto do navegador pro R2 via /api/painel/video (ver lib/r2). */
  video?: string
  /**
   * Área/dorms/vagas da MENOR tipologia ("a partir de"). Para o intervalo real do
   * empreendimento use `areaMin/areaMax` etc. — antes `bedrooms` guardava o MAIOR
   * valor e `area` o menor, o que produzia combinação inexistente no card
   * (ex.: Bem Viver Angélica aparecia como "25 m², 3 dorms", tipologia que não
   * existe: 25 m² é 1 dorm; 3 dorms tem 40 m²).
   */
  area: number
  bedrooms: number
  bathrooms: number
  parking: number
  /** Tipologias do empreendimento (menor área primeiro). 1 item = imóvel único. */
  typologies?: IPropertyTypology[]
  /**
   * Plantas DO EMPREENDIMENTO (não de uma tipologia — o dado não liga as duas
   * coisas). Alimenta a galeria da seção "Plantas e tipologias" da ficha.
   */
  plantas?: string[]
  areaMin?: number
  areaMax?: number
  bedroomsMin?: number
  bedroomsMax?: number
  parkingMin?: number
  parkingMax?: number
  salePrice: string
  rentPrice: string
  badges: string[]
  sold?: boolean
  rented?: boolean
  type: PropertyType
  purpose: PropertyPurpose[]
  description: string
  floor?: number
  yearBuilt?: number
  condominiumFee?: string
  iptu?: string
  seguroFianca?: string
  seguroIncendio?: string
  valorM2?: string
  presentationUrl?: string
  typologyCount?: number
  /** Status de entrega cru da planilha (ex: "Breve Lançamento", "Mar/28", "Pronto"). */
  entrega?: string
  amenities: string[]
  /** Características da UNIDADE (varanda, lavabo, infra ar-cond, esquadrias...) —
   *  distinto de `amenities`, que são as áreas comuns do condomínio. */
  unitFeatures?: string[]
  /** Destaque do banner (editado no painel): preço + frase curta, por empreendimento. */
  destaquePreco?: string
  destaqueTexto?: string
  agentId: string
  createdAt: string
  latitude?: number
  longitude?: number
  // Campos extras da integração Kenlo
  suites?: number
  kenloId?: string
  registrationNumber?: string
  brokerName?: string
  brokerPhone?: string
  brokerEmail?: string
  updatedAt?: string
}

export interface IPropertyFilter {
  purpose?: PropertyPurpose
  /** Abyara: prontos (usados) vs lançamentos (nunca habitados). */
  category?: PropertyCategory
  /** Estágio da obra — corte mais fino que `category`, que só separa lançamento
   *  de pronto. Derivado do campo `entrega` (ver stageLabel).
   *
   *  Aceita LISTA porque uma aba pode juntar estágios: o portal Laik mostra só
   *  "Lançamentos" e "Prontos", e o primeiro engloba breve + lançamento + obras
   *  (pedido do Ygor: menos abas, mais fácil de entender). Na URL vai separado
   *  por vírgula, como o `type`. */
  stage?: PropertyStage | PropertyStage[]
  /** Região metropolitana (SP ou ABC) - usado primariamente no tenant prontos */
  region?: 'sao-paulo' | 'abc'
  type?: PropertyType[]
  minPrice?: number
  maxPrice?: number
  minArea?: number
  maxArea?: number
  bedrooms?: number
  bathrooms?: number
  parking?: number
  city?: string
  neighborhood?: string
  amenities?: string[]
  query?: string
  /** Ano de entrega (Abyara): filtra pelo ano parseado do campo `entrega`. */
  deliveryYear?: number
  // Drawer toggle filters
  conditioned?: 'Sim' | 'Nao' | 'Indiferente'
  furnished?: 'Sim' | 'Nao' | 'Indiferente'
  petFriendly?: 'Sim' | 'Nao' | 'Indiferente'
  // Stores exact display labels selected in tipo-imovel sub-view for UI restoration
  typeLabels?: string[]
}

export interface IPropertySearchParams {
  filters: IPropertyFilter
  page: number
  perPage: number
  sortBy?: 'relevance' | 'price_asc' | 'price_desc' | 'newest'
}

export interface IPropertySearchResult {
  properties: IProperty[]
  total: number
  page: number
  totalPages: number
}
