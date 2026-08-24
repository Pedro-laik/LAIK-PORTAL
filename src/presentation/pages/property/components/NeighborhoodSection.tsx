'use client'

import { useEffect, useState } from 'react'

interface NeighborhoodSectionProps {
  neighborhood: string
  city: string
}

/* ── Dados reais do bairro (Google Places via /api/neighborhood) ── */
interface NeighborhoodApi {
  found: boolean
  description?: string
  highlights?: HighlightItem[]
  accordion?: AccordionItem[]
}

/* ── Neighborhood descriptions ── */
const NEIGHBORHOOD_DESCRIPTIONS: Record<string, string> = {
  'Vila Madalena':
    'A Vila Madalena é um bairro charmoso e cultural de São Paulo, conhecido por suas ruas arborizadas, cafés, bares e galerias de arte. Combina vida urbana ativa com clima de vizinhança tranquila, ideal para quem busca praticidade e estilo de vida autêntico.',
  Perdizes:
    'Perdizes é um bairro residencial tranquilo e arborizado, ideal para famílias. Com excelente infraestrutura de comércio, escolas renomadas e fácil acesso ao transporte público, é uma das regiões mais valorizadas da zona oeste.',
  Pinheiros:
    'Pinheiros combina a tradição de um bairro consolidado com a modernidade de seus novos empreendimentos. Próximo ao metrô e com vasta oferta gastronômica, é perfeito para quem busca praticidade e vida urbana.',
  Lapa: 'A Lapa é um bairro em constante transformação, com novos empreendimentos e boa infraestrutura de transporte. Próximo ao rio Tietê e a importantes vias de acesso, oferece boa relação custo-benefício.',
  Moema:
    'Moema é um dos bairros mais desejados de São Paulo, com ruas arborizadas, excelente comércio e proximidade ao Parque Ibirapuera. Oferece qualidade de vida e valorização constante.',
  'Itaim Bibi':
    'O Itaim Bibi é um polo financeiro e gastronômico de São Paulo. Com prédios modernos, restaurantes sofisticados e vida noturna agitada, atrai profissionais e investidores.',
  Morumbi:
    'O Morumbi é um bairro nobre com condomínios de alto padrão, áreas verdes e infraestrutura completa. Ideal para famílias que buscam espaço e segurança.',
}

/* ── Highlight cards data (2x2 grid) ── */
interface HighlightItem {
  emoji: string
  label: string
  description: string
}

const NEIGHBORHOOD_HIGHLIGHTS: Record<string, HighlightItem[]> = {
  'Vila Madalena': [
    {
      emoji: '🏘️',
      label: 'Andar pelo bairro',
      description: 'Ruas agradáveis e comércio próximo',
    },
    {
      emoji: '🚧',
      label: 'Trânsito',
      description: 'Congestionado nos horários de pico',
    },
    {
      emoji: '👨‍👩‍👧',
      label: 'Criar filhos',
      description: 'Ambientes seguros e boas escolas',
    },
    {
      emoji: '🚲',
      label: 'Uso de bicicletas',
      description: 'Boas ciclofaixas e relevo moderado',
    },
  ],
  Perdizes: [
    {
      emoji: '🏘️',
      label: 'Andar pelo bairro',
      description: 'Ruas arborizadas e comércio próximo',
    },
    {
      emoji: '🚧',
      label: 'Trânsito',
      description: 'Moderado com boas vias de acesso',
    },
    {
      emoji: '👨‍👩‍👧',
      label: 'Criar filhos',
      description: 'Ambientes seguros e boas escolas',
    },
    {
      emoji: '🚲',
      label: 'Uso de bicicletas',
      description: 'Ciclofaixas em expansão no bairro',
    },
  ],
  Pinheiros: [
    {
      emoji: '🏘️',
      label: 'Andar pelo bairro',
      description: 'Ruas movimentadas com muito comércio',
    },
    {
      emoji: '🚧',
      label: 'Trânsito',
      description: 'Intenso nos horários de pico',
    },
    {
      emoji: '👨‍👩‍👧',
      label: 'Criar filhos',
      description: 'Boas escolas e opções de lazer',
    },
    {
      emoji: '🚲',
      label: 'Uso de bicicletas',
      description: 'Boa infraestrutura cicloviária',
    },
  ],
}

const DEFAULT_HIGHLIGHTS: HighlightItem[] = [
  {
    emoji: '🏘️',
    label: 'Andar pelo bairro',
    description: 'Ruas agradáveis e comércio próximo',
  },
  {
    emoji: '🚧',
    label: 'Trânsito',
    description: 'Moderado com boas vias de acesso',
  },
  {
    emoji: '👨‍👩‍👧',
    label: 'Criar filhos',
    description: 'Ambientes seguros e boas escolas',
  },
  {
    emoji: '🚲',
    label: 'Uso de bicicletas',
    description: 'Ciclofaixas disponíveis na região',
  },
]

/* ── Accordion items data ── */
interface AccordionItem {
  emoji: string
  label: string
  summary: string
  details: string
}

const NEIGHBORHOOD_ACCORDION: Record<string, AccordionItem[]> = {
  'Vila Madalena': [
    {
      emoji: '🍜',
      label: 'Restaurantes',
      summary:
        'Oferece uma das cenas gastronômicas mais variadas e animadas da cidade, com opções para todos os gostos.',
      details:
        'Desde bistrôs descolados até restaurantes tradicionais, a Vila Madalena é referência em gastronomia. Rua Aspicuelta, Rua Mourato Coelho e arredores concentram dezenas de opções de alta qualidade.',
    },
    {
      emoji: '🏥',
      label: 'Hospitais',
      summary:
        'Conta com fácil acesso a bons hospitais e clínicas nas regiões próximas, garantindo praticidade em emergências.',
      details:
        'Hospital São Camilo, Hospital das Clínicas e diversas clínicas particulares estão a poucos minutos. A região também conta com UBSs e prontos-socorros públicos.',
    },
    {
      emoji: '🎓',
      label: 'Escolas',
      summary:
        'Dispõe de instituições de ensino reconhecidas e próximas, ideais para famílias que valorizam educação de qualidade.',
      details:
        'Colégio Bandeirantes, Escola Stance Dual, além de diversas escolas bilíngues e creches de referência. A PUC-SP fica nas proximidades.',
    },
    {
      emoji: '🌳',
      label: 'Áreas verdes',
      summary:
        'Conta com praças agradáveis e espaços tranquilos para relaxar e caminhar no dia a dia.',
      details:
        'Praça Horácio Sabino, Beco do Batman e proximidade com o Parque Villa-Lobos oferecem opções de lazer ao ar livre para moradores.',
    },
    {
      emoji: '🏪',
      label: 'Mercados',
      summary:
        'Oferece fácil acesso a supermercados, hortifrutis e lojinhas de bairro, facilitando as compras sem precisar se deslocar longe.',
      details:
        'Pão de Açúcar, St. Marche, Casa Santa Luzia e diversas feiras livres semanais tornam o abastecimento muito prático na região.',
    },
  ],
  Perdizes: [
    {
      emoji: '🍜',
      label: 'Restaurantes',
      summary:
        'Bairro com excelente variedade gastronômica, desde padarias tradicionais até restaurantes sofisticados.',
      details:
        'A Rua Turiassú e a Rua Cardoso de Almeida concentram ótimas opções. Padarias clássicas como a Galeria dos Pães e restaurantes variados atendem todos os perfis.',
    },
    {
      emoji: '🏥',
      label: 'Hospitais',
      summary:
        'Região bem servida por hospitais de referência e clínicas especializadas nas proximidades.',
      details:
        'Hospital São Camilo Pompeia, Hospital Infantil Sabará e diversas clínicas particulares estão a poucos minutos do bairro.',
    },
    {
      emoji: '🎓',
      label: 'Escolas',
      summary:
        'Um dos bairros com maior concentração de escolas renomadas de São Paulo, ideal para famílias.',
      details:
        'Colégio Santa Marcelina, Colégio Sion, PUC-SP e diversas escolas bilíngues e de ensino fundamental de alto nível.',
    },
    {
      emoji: '🌳',
      label: 'Áreas verdes',
      summary:
        'Bairro arborizado com praças agradáveis para passeios e atividades ao ar livre.',
      details:
        'Praça Amadeu Decome, Praça Nossa Senhora de Lourdes e proximidade com o Parque da Água Branca oferecem lazer para todas as idades.',
    },
    {
      emoji: '🏪',
      label: 'Mercados',
      summary:
        'Comércio local completo com supermercados, feiras livres semanais e lojas especializadas.',
      details:
        'Pão de Açúcar, Extra, St. Marche e feiras livres tradicionais garantem praticidade no dia a dia dos moradores.',
    },
  ],
}

const DEFAULT_ACCORDION: AccordionItem[] = [
  {
    emoji: '🍜',
    label: 'Restaurantes',
    summary:
      'Boa variedade de restaurantes e opções gastronômicas para o dia a dia e ocasiões especiais.',
    details:
      'A região conta com restaurantes variados, desde opções casuais até estabelecimentos mais sofisticados, atendendo diferentes paladares.',
  },
  {
    emoji: '🏥',
    label: 'Hospitais',
    summary:
      'Acesso prático a hospitais e clínicas nas proximidades, com bom atendimento em emergências.',
    details:
      'Hospitais de referência e clínicas particulares estão acessíveis, garantindo praticidade para cuidados médicos.',
  },
  {
    emoji: '🎓',
    label: 'Escolas',
    summary:
      'Instituições de ensino próximas com boa reputação, ideais para famílias com crianças.',
    details:
      'Escolas particulares e públicas de qualidade estão disponíveis na região, facilitando o acesso à educação.',
  },
  {
    emoji: '🌳',
    label: 'Áreas verdes',
    summary:
      'Praças e espaços verdes na região para momentos de lazer e contato com a natureza.',
    details:
      'Parques e praças nas proximidades oferecem opções para caminhadas, exercícios e lazer ao ar livre.',
  },
  {
    emoji: '🏪',
    label: 'Mercados',
    summary:
      'Supermercados e comércio local próximos, facilitando as compras do dia a dia.',
    details:
      'Redes de supermercados, feiras livres e lojas de conveniência atendem às necessidades dos moradores.',
  },
]

/* ── Chevron icon ── */
const ChevronDown = ({ open }: { open: boolean }) => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 20 20"
    fill="none"
    className={`flex-shrink-0 text-[#808080] transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
  >
    <path
      d="M5 7.5l5 5 5-5"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

/* ── Accordion row component ── */
const AccordionRow = ({ item }: { item: AccordionItem }) => {
  const [open, setOpen] = useState(false)

  return (
    <div className="border-b border-[#f2f2f2] last:border-b-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-start gap-4 py-5 px-4 text-left hover:bg-[#fafafa] transition-colors"
      >
        <span className="text-3xl flex-shrink-0 mt-0.5">{item.emoji}</span>
        <div className="flex-1 min-w-0">
          <p className="font-manrope text-xs font-medium text-[#808080] mb-1">
            {item.label}
          </p>
          <p className="font-manrope text-sm font-bold text-[#1a1a1a] leading-snug">
            {item.summary}
          </p>
          {open && (
            <p className="font-manrope text-sm text-[#595959] leading-relaxed mt-2">
              {item.details}
            </p>
          )}
        </div>
        <ChevronDown open={open} />
      </button>
    </div>
  )
}

/* ── Main component ── */
export const NeighborhoodSection = ({
  neighborhood,
  city,
}: NeighborhoodSectionProps) => {
  // Dados REAIS do Google Places (cacheados). Enquanto carrega/ou se indisponível,
  // cai no texto fixo por bairro (fallback gracioso — a página nunca fica vazia).
  const [live, setLive] = useState<NeighborhoodApi | null>(null)

  useEffect(() => {
    if (!neighborhood) return
    const ctrl = new AbortController()
    const qs = new URLSearchParams({ bairro: neighborhood, city }).toString()
    fetch(`/api/neighborhood?${qs}`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: NeighborhoodApi | null) => {
        if (data?.found) setLive(data)
      })
      .catch(() => {})
    return () => ctrl.abort()
  }, [neighborhood, city])

  const description =
    live?.description ??
    NEIGHBORHOOD_DESCRIPTIONS[neighborhood] ??
    `${neighborhood} é um bairro consolidado de ${city}, com boa infraestrutura urbana, opções de comércio e serviços próximos, além de fácil acesso ao transporte público. Uma ótima escolha para morar com qualidade de vida.`

  const highlights =
    live?.highlights ??
    NEIGHBORHOOD_HIGHLIGHTS[neighborhood] ??
    DEFAULT_HIGHLIGHTS
  const accordionItems =
    live?.accordion ?? NEIGHBORHOOD_ACCORDION[neighborhood] ?? DEFAULT_ACCORDION

  return (
    <div className="flex flex-col gap-5">
      {/* Title */}
      <h2 className="font-manrope text-lg font-bold text-[#1a1a1a]">
        Sobre a {neighborhood}
      </h2>

      {/* Description */}
      <p className="font-manrope text-sm text-[#595959] leading-relaxed">
        {description}
      </p>

      {/* Highlights grid: 1 col mobile → 2 col sm+ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
        {highlights.map((item) => (
          <div key={item.label} className="flex items-start gap-3">
            <span className="text-2xl flex-shrink-0 w-8 text-center mt-0.5">
              {item.emoji}
            </span>
            <div className="flex flex-col min-w-0">
              <span className="font-manrope text-xs font-medium text-[#808080] mb-0.5">
                {item.label}
              </span>
              <span className="font-manrope text-sm font-bold text-[#1a1a1a] leading-snug">
                {item.description}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Accordion list */}
      <div className="border border-[#e8e8e8] rounded-2xl overflow-hidden mt-1">
        {accordionItems.map((item) => (
          <AccordionRow key={item.label} item={item} />
        ))}
      </div>
    </div>
  )
}
