import { defaultAssistantIdentity } from '@/presentation/config/assistant'
import type { Metadata } from 'next'
import LaikContent from './LaikContent'

// Nome do assistente sai do tenant ativo (ver assistant.ts). Estava fixo em
// "Lya" — e o openGraph ainda citava "MOBI Imobiliária", sobra de um template
// anterior ao projeto. Título sem sufixo de marca: o layout já aplica
// `%s | ${branding.name}`.
const { name } = defaultAssistantIdentity()

export const metadata: Metadata = {
  title: `${name} - Assistente Virtual`,
  description: `Converse com a ${name}, sua assistente virtual de imóveis. Encontre o imóvel ideal com ajuda personalizada.`,
  openGraph: {
    title: `${name} - Assistente Virtual`,
    description: `Encontre o imóvel ideal com a assistente virtual ${name}.`,
  },
}

export default function AssistantPage() {
  return <LaikContent />
}
