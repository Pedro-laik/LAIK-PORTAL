import { LegalPage } from '@/presentation/pages/legal/LegalPage'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Termos de uso',
  description:
    'Termos e condições de uso do portal. Conheça as regras de utilização da plataforma.',
  alternates: {
    canonical: '/termos',
  },
}

const SECTIONS = [
  {
    heading: '1. Aceitação dos termos',
    body: 'Ao acessar e utilizar este portal, você concorda com os presentes Termos de uso. Caso não concorde com qualquer condição aqui descrita, recomendamos que não utilize a plataforma. (Texto placeholder — conteúdo jurídico a definir.)',
  },
  {
    heading: '2. Uso da plataforma',
    body: 'A plataforma destina-se à consulta de imóveis, agendamento de visitas e contato com a equipe comercial. O usuário compromete-se a fornecer informações verdadeiras e a não utilizar o serviço para fins ilícitos. (Texto placeholder.)',
  },
  {
    heading: '3. Anúncios e disponibilidade',
    body: 'As informações de imóveis (valores, áreas, fotos e disponibilidade) são meramente informativas e podem ser alteradas sem aviso prévio. A confirmação de qualquer condição deve ser feita junto à equipe comercial. (Texto placeholder.)',
  },
  {
    heading: '4. Propriedade intelectual',
    body: 'Todo o conteúdo do portal — marca, textos, imagens e layout — é protegido e não pode ser reproduzido sem autorização prévia. (Texto placeholder.)',
  },
  {
    heading: '5. Alterações destes termos',
    body: 'Estes Termos podem ser atualizados a qualquer momento. A versão vigente estará sempre disponível nesta página. (Texto placeholder.)',
  },
]

export default function TermosPage() {
  return (
    <LegalPage
      eyebrow="Jurídico"
      title="Termos de uso"
      intro="Estes Termos de uso regulam o acesso e a utilização do portal. Leia com atenção antes de continuar navegando."
      sections={SECTIONS}
    />
  )
}
