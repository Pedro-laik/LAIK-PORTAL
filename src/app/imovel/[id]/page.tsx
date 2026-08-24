import type { IProperty } from '@/domain/models'
import { getTenantConfig } from '@/infra/config/tenant'
import { makePropertyGateway } from '@/main/factories/infra/gateways'
import {
  BreadcrumbJsonLd,
  PropertyJsonLd,
} from '@/presentation/components/seo/JsonLd'
import type { Metadata } from 'next'
import ImovelContent from './ImovelContent'

// Marca e URL do tenant ativo. Estavam fixos em "Abyara" /
// "https://www.abyara.com.br", entao qualquer tenant publicava a marca e o
// dominio de outro nos metadados e no JSON-LD que o Google indexa.
const { branding, siteUrl: tenantSiteUrl } = getTenantConfig()

interface Props {
  params: Promise<{ id: string }>
}

async function getProperty(id: string): Promise<IProperty | null> {
  try {
    return await makePropertyGateway().getPropertyById(id)
  } catch (error) {
    console.error('[imovel/page] Error loading property:', error)
    return null
  }
}

function getSeoDescription(property: IProperty): string {
  const location =
    property.location ||
    [property.neighborhood, property.city].filter(Boolean).join(', ')
  const price = property.salePrice || property.rentPrice
  return [
    `${property.title}${location ? ` em ${location}` : ''}.`,
    property.bedrooms ? `${property.bedrooms} quartos.` : '',
    property.area ? `${property.area}m2.` : '',
    price ? `Valor: ${price}.` : '',
    `Fale com a ${branding.name} para receber atendimento.`,
  ]
    .filter(Boolean)
    .join(' ')
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const property = await getProperty(id)

  if (!property) {
    return {
      title: 'Imovel nao encontrado',
      robots: { index: false },
    }
  }

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || tenantSiteUrl
  const propertyUrl = `${baseUrl}/imovel/${property.id}`
  const seoTitle = `${property.title} | ${property.neighborhood || property.city || branding.name}`
  const seoDescription = getSeoDescription(property)
  const images = property.images?.length
    ? property.images.slice(0, 4).map((img) => ({
        url: img,
        width: 800,
        height: 600,
        alt: property.title,
      }))
    : property.image
      ? [{ url: property.image, width: 800, height: 600, alt: property.title }]
      : []

  return {
    title: seoTitle,
    description: seoDescription,
    alternates: {
      canonical: propertyUrl,
    },
    openGraph: {
      type: 'article',
      title: seoTitle,
      description: seoDescription,
      url: propertyUrl,
      images,
      locale: 'pt_BR',
      siteName: branding.name,
    },
    twitter: {
      card: images.length ? 'summary_large_image' : 'summary',
      title: seoTitle,
      description: seoDescription,
      images: property.image ? [property.image] : [],
    },
  }
}

export default async function ImovelPage({ params }: Props) {
  const { id } = await params
  const property = await getProperty(id)
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || tenantSiteUrl

  return (
    <>
      {property && <PropertyJsonLd property={property} baseUrl={baseUrl} />}
      {property && (
        <BreadcrumbJsonLd
          items={[
            { name: 'Inicio', url: baseUrl },
            { name: 'Imoveis', url: `${baseUrl}/busca` },
            {
              name: property.city || 'Sao Paulo',
              url: `${baseUrl}/busca?city=${property.city}`,
            },
            { name: property.title, url: `${baseUrl}/imovel/${property.id}` },
          ]}
        />
      )}
      <ImovelContent initialProperty={property} />
    </>
  )
}
