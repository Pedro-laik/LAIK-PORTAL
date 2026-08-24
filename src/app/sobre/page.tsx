import { SobrePage } from '@/presentation/pages/sobre/SobrePage'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  // Sem sufixo: o layout já aplica `%s | ${branding.name}`. Escrever "| Abyara"
  // aqui geraria "Sobre nós | Abyara | Abyara" — e no tenant prontos, a marca errada.
  title: 'Sobre nós',
  description:
    'Conheça a Abyara: 30 anos de mercado imobiliário em São Paulo, com atendimento consultivo em lançamentos e imóveis prontos.',
}

export default function Sobre() {
  return <SobrePage />
}
