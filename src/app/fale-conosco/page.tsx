import { ContatoPage } from '@/presentation/pages/contato/ContatoPage'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Fale Conosco | Abyara',
  description:
    'Fale com a Abyara por telefone, WhatsApp ou formulário. Nossa equipe está pronta para te atender.',
}

// /fale-conosco reaproveita a página de Contato (mesmo formulário "Fale conosco").
export default function FaleConosco() {
  return <ContatoPage />
}
