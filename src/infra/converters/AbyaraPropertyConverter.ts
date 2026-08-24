import type { IProperty, IPropertyTypology } from '@/domain/models'
import { stageLabel } from '@/infra/config/abyaraCategory'
import { ABYARA_PRESENTATION_OVERRIDES } from '@/infra/config/abyaraPresentation'

/** Registro de imagem (filename → url). Fotos reais agora vêm por empreendimento
 *  no AbyaraImageGateway; aqui o param fica por compat (recebe [] → usa o pool). */
export interface ImageRecord {
  filename: string
  url: string
}

/**
 * Linha de imóvel da planilha Abyara, como vem do endpoint /site/properties/*
 * do SDR_LAIK (mesma fonte que a Gaby usa). Mapa de colunas da planilha:
 * A=name, B=bairro, C=metragem, D=quartos, E=disposicao, F=vagas, G=entrega,
 * H=preco, I=valorM2, K=incorporador, L=endereco, P=link(PDF), S=descricao.
 */
export interface AbyaraSheetProperty {
  name: string
  bairro: string
  metragem: string
  quartos: number
  disposicao?: string
  vagas?: string
  entrega?: string
  preco: string
  valorM2?: string
  incorporador?: string
  endereco?: string
  link?: string
  descricao?: string
  zona?: string
  /** Coluna M "Abyara/Parceria": carteira própria Abyara vs. parceria. */
  origem?: string
}

/** Slug estável do nome do empreendimento (usado como id no front). */
export function slugifyName(name: string): string {
  return String(name || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function parseFirstNumber(value?: string): number {
  if (!value) return 0
  const match = String(value).match(/\d+([.,]\d+)?/)
  return match ? Number(match[0].replace(',', '.')) : 0
}

function parseCurrency(value?: string): number {
  if (!value) return Number.POSITIVE_INFINITY
  const normalized = String(value)
    .replace(/[^\d,.-]/g, '')
    .replace(/\./g, '')
    .replace(',', '.')
  const parsed = Number(normalized)
  return Number.isFinite(parsed) && parsed > 0
    ? parsed
    : Number.POSITIVE_INFINITY
}

function lowerCurrency(current: string, next: string): string {
  if (!current) return next
  if (!next) return current
  return parseCurrency(next) < parseCurrency(current) ? next : current
}

function lowerPositive(current: number, next: number): number {
  if (!current) return next
  if (!next) return current
  return Math.min(current, next)
}

/**
 * Une os badges das tipologias mantendo UMA data de entrega — a mais distante.
 *
 * Tipologias do mesmo empreendimento às vezes têm previsão diferente (Bem Viver
 * Angélica: "abr./28" numas, "Mai/28" noutras) e o card acabava exibindo as duas
 * datas lado a lado, como se fossem dois selos. A obra fica pronta na última
 * data, então é ela que vale pro empreendimento. Badges que não são data
 * ("Pronto", "Breve Lançamento", zona) passam intactos.
 */
function dedupeEntregaBadges(badges: string[]): string[] {
  const out: string[] = []
  let dataBadge: { texto: string; chave: number } | null = null

  for (const badge of badges) {
    const parsed = parseEntregaBadge(badge)
    if (!parsed) {
      if (!out.includes(badge)) out.push(badge)
      continue
    }
    if (!dataBadge || parsed > dataBadge.chave) {
      dataBadge = { texto: badge, chave: parsed }
    }
  }

  return dataBadge ? [dataBadge.texto, ...out] : out
}

/** ano*12+mês de um badge de entrega ("Mai/28", "abr./28", "12/27"); null se não é data. */
function parseEntregaBadge(badge: string): number | null {
  const e = badge.toLowerCase().trim()
  const meses: Record<string, number> = {
    jan: 1,
    fev: 2,
    mar: 3,
    abr: 4,
    mai: 5,
    jun: 6,
    jul: 7,
    ago: 8,
    set: 9,
    out: 10,
    nov: 11,
    dez: 12,
  }
  // "mai/28", "abr./28", "ago27" (a planilha tem as três formas)
  const nomeado = e.match(/([a-zç]{3,})\.?\/?\s?(\d{2,4})/)
  if (nomeado) {
    const mes = meses[nomeado[1].slice(0, 3)]
    if (mes) {
      const ano = Number(nomeado[2])
      return (ano < 100 ? 2000 + ano : ano) * 12 + mes
    }
  }
  const numerico = e.match(/^(\d{1,2})\/(\d{2,4})$/)
  if (numerico) {
    const mes = Number(numerico[1])
    const ano = Number(numerico[2])
    if (mes >= 1 && mes <= 12) {
      return (ano < 100 ? 2000 + ano : ano) * 12 + mes
    }
  }
  return null
}

/** Rótulo da tipologia: a `disposicao` da planilha; sem ela, monta pelos dorms. */
function typologyLabel(p: AbyaraSheetProperty, bedrooms: number): string {
  const raw = (p.disposicao || '').trim()
  if (raw) return raw
  if (bedrooms >= 1) return `${bedrooms} ${bedrooms === 1 ? 'dorm' : 'dorms'}`
  return 'Studio'
}

function cityFromZona(zona?: string): { city: string; state: string } {
  if (zona === 'Rio de Janeiro') return { city: 'Rio de Janeiro', state: 'RJ' }
  if (zona === 'ABC') return { city: 'Santo André', state: 'SP' }
  return { city: 'São Paulo', state: 'SP' }
}

/**
 * As 7 cidades do ABC paulista — MESMA lista que o ProntosPropertyGateway usa
 * pra filtrar `region=abc`. Fica aqui pra que filtro e roteamento de lead não
 * divirjam: quando só "Santo André" contava, imóvel de São Bernardo/São
 * Caetano/Mauá aparecia no filtro do ABC mas o lead ia pra roleta do site
 * (medido em 10/ago: 6 dos 16 imóveis do ABC caíam na fila errada).
 */
const ABC_CITIES = new Set([
  'santo andre',
  'sao bernardo do campo',
  'sao caetano do sul',
  'diadema',
  'maua',
  'ribeirao pires',
  'rio grande da serra',
])

/**
 * Imóvel/empreendimento do ABC paulista. Usado pra rotear o lead do form de
 * contato pra roleta certa no Sigavi (Apartamentos ABC 5246 vs. Site Abyara
 * 5233). Aceita IProperty ou IProject (ambos têm city?/badges).
 *
 * Lançamentos identifica por zona 'ABC' (badge); Prontos, que vem da Kenlo com
 * endereço real, identifica pela CIDADE — daí as duas checagens.
 */
export function isAbcLocation(o: {
  city?: string
  badges?: string[]
}): boolean {
  if ((o.badges ?? []).includes('ABC')) return true
  const city = (o.city || '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()
  return ABC_CITIES.has(city)
}

/**
 * Fuzzy match: retorna URLs das imagens cujo filename contém todas as partes
 * significativas do slug do empreendimento (partes > 2 chars).
 * Ex: "Planik Jac" → ["planik","jac"] → matches "0-PLANIK-JAC-Fachada_...webp"
 */
export function matchImages(name: string, records: ImageRecord[]): string[] {
  const parts = slugifyName(name)
    .split('-')
    .filter((p) => p.length > 2)
  if (parts.length === 0) return []
  return records
    .filter((r) => parts.every((p) => r.filename.toLowerCase().includes(p)))
    .map((r) => r.url)
}

/** Converte uma linha da planilha Abyara no modelo IProperty do front. */
export function convertAbyaraProperty(
  p: AbyaraSheetProperty,
  imageRecords: ImageRecord[] = [],
): IProperty {
  const { city, state } = cityFromZona(p.zona)
  const id = slugifyName(p.name)
  const badges: string[] = []
  if (p.entrega) badges.push(p.entrega)
  if (p.zona) badges.push(p.zona)

  const imgs = matchImages(p.name, imageRecords)
  const area = parseFirstNumber(p.metragem)
  const bedrooms = p.quartos || 0
  const parking = parseFirstNumber(p.vagas)

  // Esta linha da planilha É uma tipologia. O agrupamento por empreendimento
  // (convertAbyaraProperties) junta as tipologias irmãs nesta mesma lista.
  const typology: IPropertyTypology = {
    label: typologyLabel(p, bedrooms),
    area,
    bedrooms,
    parking,
    price: p.preco || '',
    valorM2: p.valorM2 || undefined,
  }

  return {
    id,
    code: id,
    title: p.name,
    location: [p.bairro, city].filter(Boolean).join(', '),
    address: p.endereco || '',
    neighborhood: p.bairro || '',
    city,
    state,
    // Foto real do ABY-SITE quando casa pelo nome. SEM MATCH → vazio, e o
    // `PropertyImage` mostra o placeholder de marca ("Foto em breve").
    //
    // Antes caía num pool de fachadas genéricas, o que colocava a foto de OUTRO
    // empreendimento no card — pior que não ter foto (o cliente vê prédio errado).
    // Pedido Abyara 04/08/2026 (Ygor): faltando imagem, subir com imagem
    // provisória genérica e listar os projetos pra checar com a Gabi.
    image: imgs[0] ?? '',
    images: imgs,
    area,
    bedrooms,
    // Planilha não traz banheiros; enriquecer no detalhe se necessário.
    bathrooms: 0,
    parking,
    typologies: [typology],
    areaMin: area,
    areaMax: area,
    bedroomsMin: bedrooms,
    bedroomsMax: bedrooms,
    parkingMin: parking,
    parkingMax: parking,
    salePrice: p.preco || '',
    rentPrice: '',
    badges,
    type: 'apartamento',
    purpose: ['comprar'],
    description: p.descricao || '',
    valorM2: p.valorM2 || undefined,
    presentationUrl:
      ABYARA_PRESENTATION_OVERRIDES[id] || p.link || undefined,
    typologyCount: 1,
    entrega: p.entrega || '',
    amenities: [],
    agentId: '',
    createdAt: '',
  }
}

/**
 * A planilha Abyara lista cada tipologia como uma LINHA; a busca mostra um card
 * por empreendimento. Aqui as linhas irmãs viram `typologies[]` + os intervalos
 * `areaMin/areaMax`, `bedroomsMin/Max`, `parkingMin/Max`.
 *
 * ⚠️ Por que os intervalos existem (pedido Abyara 04/08/2026 — Ygor: "metragem e
 * dormitórios não batem com a realidade"): antes o card guardava a MENOR área com
 * o MAIOR número de dorms, uma combinação que não existe. Medido no catálogo de
 * 04/08/2026: 51 dos 80 empreendimentos com mais de uma tipologia exibiam número
 * inventado — ex.: "Bem Viver Angélica, 25 m², 3 dorms", quando 25 m² é 1 dorm e
 * 3 dorms tem 40 m². Agora o card diz "25 a 40 m², 1 a 3 dorms".
 *
 * Os campos singulares (`area`, `bedrooms`, `parking`) passam a ser o MÍNIMO —
 * coerentes com o "a partir de" do preço — pra quem consome um valor só.
 */
export function convertAbyaraProperties(
  rows: AbyaraSheetProperty[],
  imageRecords: ImageRecord[] = [],
): IProperty[] {
  const grouped = new Map<string, IProperty>()
  const typologyKeys = new Map<string, Set<string>>()

  for (const row of rows) {
    const property = convertAbyaraProperty(row, imageRecords)
    const typology = property.typologies?.[0]
    const typologyKey = [
      property.area,
      property.bedrooms,
      property.parking,
      property.salePrice,
    ].join('|')
    const current = grouped.get(property.id)

    if (!current) {
      grouped.set(property.id, property)
      typologyKeys.set(property.id, new Set([typologyKey]))
      continue
    }

    // Tipologia repetida (mesma área/dorms/vagas/preço) não entra de novo.
    const keys = typologyKeys.get(property.id)
    if (keys && !keys.has(typologyKey)) {
      keys.add(typologyKey)
      current.typologyCount = (current.typologyCount || 1) + 1
      if (typology)
        current.typologies = [...(current.typologies ?? []), typology]
    }

    // Intervalos reais do empreendimento.
    current.areaMin = lowerPositive(current.areaMin ?? 0, property.area)
    current.areaMax = Math.max(current.areaMax ?? 0, property.area)
    current.bedroomsMin = Math.min(
      current.bedroomsMin ?? property.bedrooms,
      property.bedrooms,
    )
    current.bedroomsMax = Math.max(current.bedroomsMax ?? 0, property.bedrooms)
    current.parkingMin = Math.min(
      current.parkingMin ?? property.parking,
      property.parking,
    )
    current.parkingMax = Math.max(current.parkingMax ?? 0, property.parking)

    // Singulares = piso do intervalo (o "a partir de").
    current.area = current.areaMin
    current.bedrooms = current.bedroomsMin
    current.parking = current.parkingMin

    current.salePrice = lowerCurrency(current.salePrice, property.salePrice)
    current.valorM2 =
      lowerCurrency(current.valorM2 || '', property.valorM2 || '') ||
      current.valorM2
    current.presentationUrl =
      current.presentationUrl || property.presentationUrl
    current.description = current.description || property.description
    current.address = current.address || property.address
    current.badges = dedupeEntregaBadges([
      ...current.badges,
      ...property.badges,
    ])
  }

  // Menor área primeiro — é a ordem que a ficha lista as plantas.
  for (const property of grouped.values()) {
    property.typologies?.sort(
      (a, b) => a.area - b.area || a.bedrooms - b.bedrooms,
    )

    // A data crua da planilha ("Jun/27") ia direto pro badge sem dizer o que
    // significa. Aqui ela vira ESTÁGIO ("Breve Lançamento"/"Lançamento"/"Em
    // obras"/"Pronto"). Feito só agora, no fim, porque o dedupe acima precisa
    // das datas pra escolher a mais distante entre as tipologias — essa é a
    // que vale pro empreendimento, e é dela que o estágio é calculado.
    const dateBadgeIdx = property.badges.findIndex(
      (b) => parseEntregaBadge(b) !== null,
    )
    if (dateBadgeIdx !== -1) {
      const dataVencedora = property.badges[dateBadgeIdx]
      property.entrega = dataVencedora // mantém coerente com o badge exibido
      property.badges[dateBadgeIdx] = stageLabel({ entrega: dataVencedora })
    } else if (property.entrega) {
      // Sem badge de data (ex.: "Breve Lançamento", "Pronto") — normaliza o
      // texto da planilha pro rótulo canônico ("Breve Lçto" → "Breve Lançamento").
      const label = stageLabel({ entrega: property.entrega })
      const idx = property.badges.indexOf(property.entrega)
      if (idx !== -1) property.badges[idx] = label
      else if (!property.badges.includes(label)) property.badges.unshift(label)
    }
  }

  return Array.from(grouped.values())
}
