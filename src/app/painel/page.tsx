import { getTenantConfig } from '@/infra/config/tenant'
import { AdminPanel } from '@/presentation/pages/admin/AdminPanel'
import { ProntosCatalogAdmin } from '@/presentation/pages/admin/ProntosCatalogAdmin'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Painel administrativo',
  robots: { index: false, follow: false }, // painel não indexa
}

export default function PainelPage() {
  // Prontos gerencia o catálogo `catalogo_imoveis_prontos` (1 doc = 1 imóvel);
  // Abyara segue no AdminPanel original (empreendimentos/conteúdo), intacto.
  if (getTenantConfig().tenant === 'prontos') {
    return <ProntosCatalogAdmin />
  }
  return <AdminPanel />
}
