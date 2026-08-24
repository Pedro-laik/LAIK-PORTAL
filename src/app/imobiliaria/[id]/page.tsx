import type { Metadata } from 'next'
import { AgencyDetailsPage } from '@/presentation/pages/agency/AgencyDetailsPage'
import { MOCK_AGENCIES } from '@/infra/mocks'

export async function generateStaticParams() {
  return MOCK_AGENCIES.map((a) => ({ id: a.id }))
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const agency = MOCK_AGENCIES.find((a) => a.id === id)
  return {
    title: agency ? `${agency.name} | Kenlo` : 'Imobiliaria | Kenlo',
    description: agency?.description || 'Detalhes da imobiliaria parceira Kenlo.',
  }
}

export default function ImobiliariaPage() {
  return <AgencyDetailsPage />
}
