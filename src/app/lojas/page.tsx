import { getTenantConfig } from '@/infra/config/tenant'
import { LojasPage } from '@/presentation/pages/lojas/LojasPage'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

export const metadata: Metadata = {
  // Sem sufixo: o layout já aplica `%s | ${branding.name}`.
  title: 'Nossas unidades',
  description:
    'Encontre a unidade Abyara mais próxima de você: Ibirapuera, em São Paulo, e ABC, em Santo André.',
}

export default function Lojas() {
  // Lojas físicas são do CLIENTE (ver TenantInstitutional). Um tenant sem
  // unidade cadastrada devolve 404 em vez de listar as lojas de outra empresa.
  if (!getTenantConfig().institutional.storesPage) {
    notFound()
  }
  return <LojasPage />
}
