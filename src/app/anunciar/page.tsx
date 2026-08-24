import { getTenantConfig } from '@/infra/config/tenant'
import { AdvertisePage } from '@/presentation/pages/advertise/AdvertisePage'
import type { Metadata } from 'next'

// Marca do tenant ativo. Os metadados citavam "Abyara" fixo, entao todo tenant
// anunciava a marca de outro (e o titulo saia "X | Abyara | <marca>", porque o
// layout ja aplica o template `%s | ${branding.name}`).
const { name: brand } = getTenantConfig().branding

export const metadata: Metadata = {
  // Sem sufixo de marca: o layout já aplica `%s | ${branding.name}`.
  title: 'Vender ou Alugar seu Imóvel',
  description: `Encontre imobiliárias parceiras ${brand} na sua região para anunciar a venda ou locação do seu imóvel.`,
}

export default function AnunciarPage() {
  return <AdvertisePage />
}
