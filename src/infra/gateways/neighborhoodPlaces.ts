/**
 * Dados REAIS de bairro via Google Places (Nearby Search) — substitui o texto
 * genérico hardcoded da seção "Sobre o bairro".
 *
 * Fluxo: bairro+cidade → Geocoding (centróide) → Places Nearby por categoria
 * (restaurante, hospital, escola, parque, mercado) + transporte. Deriva contagem,
 * destaques (nome + nota) e textos factuais. NÃO usa IA — só dado do Google.
 *
 * A chave (GOOGLE_MAPS_SERVER_KEY) só é usada aqui no servidor. O resultado é
 * caro (1 geocode + ~6 chamadas), então o caller cacheia em Mongo por bairro.
 */

const GEOCODE_URL = 'https://maps.googleapis.com/maps/api/geocode/json'
// Places API (New) — searchNearby (POST). O legado (nearbysearch/json) NÃO está
// habilitado no projeto; só a versão nova.
const NEARBY_URL = 'https://places.googleapis.com/v1/places:searchNearby'
const RADIUS = 1200 // ~15 min a pé — recorte de bairro

export interface NeighborhoodPlace {
  name: string
  rating?: number
  reviews?: number
}
export interface NeighborhoodCategory {
  key: string
  emoji: string
  label: string
  count: number // nº retornado (20 = "20+", teto de página do Places)
  capped: boolean
  top: NeighborhoodPlace[]
  summary: string
  details: string
}
export interface NeighborhoodHighlight {
  emoji: string
  label: string
  description: string
}
export interface NeighborhoodInfo {
  neighborhood: string
  city: string
  description: string
  highlights: NeighborhoodHighlight[]
  accordion: NeighborhoodCategory[]
  source: 'google-places'
  generatedAt: string
  /** null quando o Google não achou o bairro (caller usa fallback). */
  found: boolean
}

interface NearbyResult {
  name?: string
  rating?: number
  user_ratings_total?: number
  business_status?: string
}

type LatLng = { lat: number; lng: number }

async function geocode(query: string, key: string): Promise<LatLng | null> {
  const url = `${GEOCODE_URL}?address=${encodeURIComponent(query)}&key=${key}&region=br&language=pt-BR`
  const res = await fetch(url)
  if (!res.ok) return null
  const data = (await res.json()) as {
    status?: string
    results?: { geometry?: { location?: LatLng } }[]
  }
  const loc = data.results?.[0]?.geometry?.location
  if (data.status === 'OK' && loc && typeof loc.lat === 'number') {
    return { lat: loc.lat, lng: loc.lng }
  }
  return null
}

interface NewPlace {
  displayName?: { text?: string }
  rating?: number
  userRatingCount?: number
  businessStatus?: string
}

async function nearby(
  loc: LatLng,
  type: string,
  key: string,
): Promise<NearbyResult[]> {
  const res = await fetch(NEARBY_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': key,
      'X-Goog-FieldMask':
        'places.displayName,places.rating,places.userRatingCount,places.businessStatus',
    },
    body: JSON.stringify({
      includedTypes: [type],
      maxResultCount: 20,
      languageCode: 'pt-BR',
      locationRestriction: {
        circle: {
          center: { latitude: loc.lat, longitude: loc.lng },
          radius: RADIUS,
        },
      },
    }),
  })
  const data = (await res.json()) as {
    error?: { status?: string; message?: string }
    places?: NewPlace[]
  }
  if (data.error) {
    // PERMISSION_DENIED (API não liberada na key) etc. — propaga pra caller saber.
    throw new Error(
      `Places(New) ${data.error.status || res.status}: ${data.error.message || ''}`,
    )
  }
  return (data.places || []).map((p) => ({
    name: p.displayName?.text,
    rating: p.rating,
    user_ratings_total: p.userRatingCount,
    business_status: p.businessStatus,
  }))
}

/** Ordena por relevância (nota × log de avaliações) e pega os N melhores nomes. */
function topPlaces(results: NearbyResult[], n: number): NeighborhoodPlace[] {
  return results
    .filter((r) => r.name && r.business_status !== 'CLOSED_PERMANENTLY')
    .map((r) => ({
      name: r.name as string,
      rating: r.rating,
      reviews: r.user_ratings_total,
      _score: (r.rating || 0) * Math.log10((r.user_ratings_total || 0) + 10),
    }))
    .sort((a, b) => b._score - a._score)
    .slice(0, n)
    .map(({ name, rating, reviews }) => ({ name, rating, reviews }))
}

function nmeIntro(top: NeighborhoodPlace[]): string {
  const names = top
    .map((p) => (p.rating ? `${p.name} (${p.rating.toFixed(1)}★)` : p.name))
    .join(', ')
  return names ? `Destaques: ${names}.` : ''
}

const CATS: {
  key: string
  emoji: string
  label: string
  type: string
  much: string
  some: string
  few: string
}[] = [
  {
    key: 'restaurantes',
    emoji: '🍜',
    label: 'Restaurantes',
    type: 'restaurant',
    much: 'Ótima e variada cena gastronômica a pé, com muitas opções por perto.',
    some: 'Boa oferta de restaurantes e opções gastronômicas nas proximidades.',
    few: 'Algumas opções de restaurantes na região.',
  },
  {
    key: 'hospitais',
    emoji: '🏥',
    label: 'Hospitais',
    type: 'hospital',
    much: 'Vários hospitais e clínicas por perto — atendimento acessível em emergências.',
    some: 'Acesso prático a hospitais e clínicas nas proximidades.',
    few: 'Atendimento de saúde a curta distância.',
  },
  {
    key: 'escolas',
    emoji: '🎓',
    label: 'Escolas',
    type: 'school',
    much: 'Muitas escolas próximas — ótimo para famílias com crianças.',
    some: 'Instituições de ensino próximas para diferentes idades.',
    few: 'Algumas escolas na região.',
  },
  {
    key: 'parques',
    emoji: '🌳',
    label: 'Áreas verdes',
    type: 'park',
    much: 'Boas praças e parques por perto para lazer ao ar livre.',
    some: 'Praças e áreas verdes nas proximidades.',
    few: 'Alguma área verde na região.',
  },
  {
    key: 'mercados',
    emoji: '🏪',
    label: 'Mercados',
    type: 'supermarket',
    much: 'Muitos mercados e comércio de bairro a pé — compras muito práticas.',
    some: 'Supermercados e comércio local próximos.',
    few: 'Algumas opções de mercado na região.',
  },
]

function tierText(count: number, c: (typeof CATS)[number]): string {
  if (count >= 8) return c.much
  if (count >= 3) return c.some
  return c.few
}

/**
 * Calcula o NeighborhoodInfo real de um bairro. Lança se a Places API não estiver
 * habilitada (REQUEST_DENIED) para o caller diferenciar de "bairro não achado".
 */
export async function computeNeighborhoodInfo(
  neighborhood: string,
  city: string,
  key: string,
  nowIso: string,
): Promise<NeighborhoodInfo> {
  const base: NeighborhoodInfo = {
    neighborhood,
    city,
    description: '',
    highlights: [],
    accordion: [],
    source: 'google-places',
    generatedAt: nowIso,
    found: false,
  }

  const loc = await geocode(`${neighborhood}, ${city}, Brasil`, key)
  if (!loc) return base

  // Categorias em paralelo + transporte (pra derivar o highlight de mobilidade).
  const [catResults, transit] = await Promise.all([
    Promise.all(CATS.map((c) => nearby(loc, c.type, key))),
    nearby(loc, 'transit_station', key).catch(() => [] as NearbyResult[]),
  ])

  const accordion: NeighborhoodCategory[] = CATS.map((c, i) => {
    const results = catResults[i]
    const count = results.length
    const top = topPlaces(results, 3)
    return {
      key: c.key,
      emoji: c.emoji,
      label: c.label,
      count,
      capped: count >= 20,
      top,
      summary: tierText(count, c),
      details: nmeIntro(top) || tierText(count, c),
    }
  })

  const byKey = Object.fromEntries(accordion.map((a) => [a.key, a]))
  const nRest = byKey.restaurantes.count
  const nMerc = byKey.mercados.count
  const nEsc = byKey.escolas.count
  const nParq = byKey.parques.count
  const nTransit = transit.length

  const highlights: NeighborhoodHighlight[] = [
    {
      emoji: '🏘️',
      label: 'Andar pelo bairro',
      description:
        nRest + nMerc >= 12
          ? 'Muito comércio e serviços a pé'
          : 'Comércio e serviços nas proximidades',
    },
    {
      emoji: '🚇',
      label: 'Transporte',
      description:
        nTransit >= 3
          ? 'Bem servido de transporte público'
          : nTransit >= 1
            ? 'Transporte público na região'
            : 'Acesso pelas vias principais',
    },
    {
      emoji: '👨‍👩‍👧',
      label: 'Criar filhos',
      description:
        nEsc >= 5
          ? 'Muitas escolas e opções próximas'
          : 'Escolas e serviços por perto',
    },
    {
      emoji: '🌳',
      label: 'Lazer e verde',
      description:
        nParq >= 3
          ? 'Boas praças e parques por perto'
          : 'Praças e áreas verdes na região',
    },
  ]

  const cap = (n: number) => (n >= 20 ? '20+' : String(n))
  const description =
    `${neighborhood}, em ${city}, tem boa oferta de serviços por perto: ` +
    `${cap(nRest)} restaurantes, ${cap(nMerc)} mercados, ${cap(nEsc)} escolas e ` +
    `${cap(nParq)} áreas verdes num raio de ~1 km${nTransit ? ', além de transporte público a pé' : ''}. ` +
    'Dados do Google Maps.'

  return {
    ...base,
    found: true,
    description,
    highlights,
    accordion,
  }
}
