import type { IProperty } from '@/domain/models'
import { getTenantConfig } from '@/infra/config/tenant'

interface OrganizationJsonLdProps {
  name?: string
  url?: string
  logo?: string
}

export function OrganizationJsonLd(props: OrganizationJsonLdProps = {}) {
  const { branding, siteUrl } = getTenantConfig()
  const name = props.name ?? branding.legalName
  const url = props.url ?? siteUrl
  const logo = props.logo ?? `${siteUrl}/logo.png`
  const sameAs = Object.values(branding.social).filter(Boolean)

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'RealEstateAgent',
    name,
    url,
    logo,
    sameAs,
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'São Paulo',
      addressRegion: 'SP',
      addressCountry: 'BR',
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: '-23.5505',
      longitude: '-46.6333',
    },
    openingHoursSpecification: {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      opens: '09:00',
      closes: '18:00',
    },
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  )
}

interface BreadcrumbJsonLdProps {
  items: { name: string; url: string }[]
}

export function BreadcrumbJsonLd({ items }: BreadcrumbJsonLdProps) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  )
}

interface PropertyJsonLdProps {
  property: IProperty
  baseUrl?: string
}

export function PropertyJsonLd({ property, baseUrl }: PropertyJsonLdProps) {
  const url = baseUrl ?? getTenantConfig().siteUrl
  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'RealEstateListing',
    name: property.title,
    description:
      property.description ||
      `${property.title} - ${property.location}. ${property.bedrooms} quartos, ${property.bathrooms} banheiros, ${property.area}m².`,
    url: `${url}/imovel/${property.id}`,
    datePosted: new Date().toISOString(),
    image: property.images?.length ? property.images : property.image ? [property.image] : [],
    address: {
      '@type': 'PostalAddress',
      streetAddress: property.address || '',
      addressLocality: property.city || '',
      addressRegion: property.state || 'SP',
      addressCountry: 'BR',
      postalCode: '',
    },
    ...(property.latitude && property.longitude
      ? {
          geo: {
            '@type': 'GeoCoordinates',
            latitude: String(property.latitude),
            longitude: String(property.longitude),
          },
        }
      : {}),
  }

  // Adicionar ofertas de venda e aluguel
  const offers: Record<string, unknown>[] = []

  if (property.salePrice) {
    offers.push({
      '@type': 'Offer',
      price: parsePriceBRL(property.salePrice),
      priceCurrency: 'BRL',
      availability: 'https://schema.org/InStock',
      category: 'Venda',
    })
  }

  if (property.rentPrice) {
    offers.push({
      '@type': 'Offer',
      price: parsePriceBRL(property.rentPrice),
      priceCurrency: 'BRL',
      availability: 'https://schema.org/InStock',
      category: 'Aluguel',
    })
  }

  if (offers.length === 1) {
    schema.offers = offers[0]
  } else if (offers.length > 1) {
    schema.offers = offers
  }

  // Adicionar detalhes do imovel
  schema.additionalProperty = [
    {
      '@type': 'PropertyValue',
      name: 'Quartos',
      value: property.bedrooms,
    },
    {
      '@type': 'PropertyValue',
      name: 'Banheiros',
      value: property.bathrooms,
    },
    {
      '@type': 'PropertyValue',
      name: 'Área',
      value: `${property.area}m²`,
      unitCode: 'MTK',
    },
    {
      '@type': 'PropertyValue',
      name: 'Vagas',
      value: property.parking,
    },
  ]

  // Remover campos undefined
  const cleanSchema = JSON.parse(JSON.stringify(schema))

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(cleanSchema) }}
    />
  )
}

interface SearchResultsJsonLdProps {
  query?: string
  totalResults?: number
  baseUrl?: string
}

export function SearchResultsJsonLd({
  query,
  totalResults,
  baseUrl,
}: SearchResultsJsonLdProps) {
  const tenant = getTenantConfig()
  const url = baseUrl ?? tenant.siteUrl
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    url,
    name: tenant.branding.legalName,
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${url}/busca?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
    ...(query && totalResults !== undefined
      ? {
          mainEntity: {
            '@type': 'ItemList',
            name: `Resultados para "${query}"`,
            numberOfItems: totalResults,
          },
        }
      : {}),
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  )
}

interface FAQJsonLdProps {
  questions: { question: string; answer: string }[]
}

export function FAQJsonLd({ questions }: FAQJsonLdProps) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: questions.map((q) => ({
      '@type': 'Question',
      name: q.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: q.answer,
      },
    })),
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  )
}

// Helper: extrai valor numerico de string de preco BRL
function parsePriceBRL(price: string): number {
  const cleaned = price.replace(/[^\d,]/g, '').replace(',', '.')
  return Number.parseFloat(cleaned) || 0
}
