import { ContatoPage } from '@/presentation/pages/contato/ContatoPage'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  // Sem sufixo: o layout já aplica `%s | ${branding.name}`.
  title: 'Contato',
  description:
    'Entre em contato com a Abyara por telefone, WhatsApp ou formulário. Nossa equipe está pronta para te atender.',
}

export default function Contato() {
  return <ContatoPage />
}
