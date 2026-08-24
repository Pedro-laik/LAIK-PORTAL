import { getTenantConfig } from '@/infra/config/tenant'
import { TrintaAnosPage } from '@/presentation/pages/trinta-anos/TrintaAnosPage'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

export const metadata: Metadata = {
  // Sem sufixo de marca: o layout já aplica `%s | ${branding.name}`.
  title: '30 anos',
  description:
    'Celebre os 30 anos da Abyara: três décadas de história no mercado imobiliário, com o vídeo comemorativo, nossos líderes e principais parceiros.',
}

export default function TrintaAnos() {
  // Página de aniversário é institucional do CLIENTE (ver TenantInstitutional).
  // Num tenant white-label ela não existe — sem este gate, o portal Laik
  // publicaria uma página sobre os 30 anos de outra empresa.
  if (!getTenantConfig().institutional.anniversaryPage) {
    notFound()
  }
  return <TrintaAnosPage />
}
