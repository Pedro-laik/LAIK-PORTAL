import { getTenantConfig } from '@/infra/config/tenant'
import { ContatoPage } from '@/presentation/pages/contato/ContatoPage'
import type { Metadata } from 'next'

// Marca do tenant ativo. Os metadados citavam "Abyara" fixo, entao todo tenant
// anunciava a marca de outro (e o titulo saia "X | Abyara | <marca>", porque o
// layout ja aplica o template `%s | ${branding.name}`).
const { name: brand } = getTenantConfig().branding

export const metadata: Metadata = {
  // Sem sufixo: o layout já aplica `%s | ${branding.name}`.
  title: 'Contato',
  description: `Entre em contato com a ${brand} por telefone, WhatsApp ou formulário. Nossa equipe está pronta para te atender.`,
}

export default function Contato() {
  return <ContatoPage />
}
