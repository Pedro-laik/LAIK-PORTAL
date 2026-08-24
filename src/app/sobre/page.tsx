import { getTenantConfig } from '@/infra/config/tenant'
import { SobrePage } from '@/presentation/pages/sobre/SobrePage'
import type { Metadata } from 'next'

// Marca do tenant ativo: a descricao afirmava "a Abyara: 30 anos" fixo.
const { name: brand } = getTenantConfig().branding

export const metadata: Metadata = {
  // Sem sufixo: o layout já aplica `%s | ${branding.name}`. Escrever "| Abyara"
  // aqui geraria "Sobre nós | Abyara | Abyara" — e no tenant prontos, a marca errada.
  title: 'Sobre nós',
  description: `Conheça a ${brand}: atendimento consultivo em lançamentos e imóveis prontos em São Paulo.`,
}

export default function Sobre() {
  return <SobrePage />
}
