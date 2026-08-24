import { getTenantConfig } from '@/infra/config/tenant'
import { MOCK_PROJECTS } from '@/infra/mocks'
import { BreadcrumbJsonLd } from '@/presentation/components/seo/JsonLd'
import type { Metadata } from 'next'
import ProjetoContent from './ProjetoContent'

// Marca do tenant ativo. Os metadados citavam "Abyara" fixo, entao todo tenant
// anunciava a marca de outro (e o titulo saia "X | Abyara | <marca>", porque o
// layout ja aplica o template `%s | ${branding.name}`).
const { name: brand } = getTenantConfig().branding

interface Props {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const project = MOCK_PROJECTS.find((p) => p.id === id)

  if (!project) {
    return {
      title: 'Projeto não encontrado',
      robots: { index: false },
    }
  }

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.kenlo.com.br'
  const projectUrl = `${baseUrl}/projeto/${project.id}`

  const seoTitle = `${project.name} - ${project.bedroomsRange} quartos, ${project.areaRange} | ${project.location}`
  const seoDescription = `${project.name} em ${project.location}. ${project.bedroomsRange} quartos, ${project.bathroomsRange} banheiros, ${project.areaRange}, ${project.parkingRange} vagas. A partir de ${project.startingPrice}. Conheça as unidades disponíveis!`

  return {
    title: seoTitle,
    description: seoDescription,
    alternates: {
      canonical: projectUrl,
    },
    openGraph: {
      type: 'article',
      title: seoTitle,
      description: seoDescription,
      url: projectUrl,
      images: project.logoImage
        ? [
            {
              url: project.logoImage,
              width: 800,
              height: 600,
              alt: project.name,
            },
          ]
        : [],
      locale: 'pt_BR',
      siteName: brand,
    },
    twitter: {
      card: 'summary_large_image',
      title: seoTitle,
      description: seoDescription,
      images: project.logoImage ? [project.logoImage] : [],
    },
  }
}

export function generateStaticParams() {
  return MOCK_PROJECTS.map((project) => ({
    id: project.id,
  }))
}

export default async function ProjetoPage({ params }: Props) {
  const { id } = await params
  const project = MOCK_PROJECTS.find((p) => p.id === id)
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.kenlo.com.br'

  return (
    <>
      {project && (
        <BreadcrumbJsonLd
          items={[
            { name: 'Início', url: baseUrl },
            { name: 'Projetos', url: `${baseUrl}/busca` },
            {
              name: project.location,
              url: `${baseUrl}/busca?city=${encodeURIComponent(project.location)}`,
            },
            { name: project.name, url: `${baseUrl}/projeto/${project.id}` },
          ]}
        />
      )}
      <ProjetoContent />
    </>
  )
}
