'use client'

/**
 * ✅ NO AR DE NOVO DESDE 07/08/2026 — `src/app/sobre/page.tsx` recriado, e o rodapé
 * voltou a apontar "Sobre nós" pra cá em vez do site antigo.
 *
 * Histórico, pra não se repetir: em 06/08 a rota foi REMOVIDA porque o conteúdo era
 * do template e NÃO era da Abyara — os números (+15.000 imóveis vendidos, +40.000
 * clientes, 12 unidades), a linha do tempo citando abertura no Rio de Janeiro e o
 * Missão/Visão/Valores genérico. Estava publicado e linkado no rodapé. Informação
 * inventada em site institucional é o ponto mais sensível deste projeto — a Abyara
 * já reclamou disso uma vez.
 *
 * O que destravou: o Pedro trouxe o texto institucional oficial (INSTITUCIONAL_ABYARA,
 * cópia da página "A Abyara") e trocou os números inventados por dados verificáveis —
 * 30 anos, CRECI 42766-J e os telefones de atendimento. A linha do tempo fictícia deu
 * lugar a "Como trabalhamos", que descreve processo e não afirma história. Ele
 * confirmou a origem do texto em 07/08.
 *
 * ⚠️ Número novo aqui (imóveis vendidos, clientes, unidades, VGV) só entra com fonte
 * confirmada pela Abyara. Sem fonte, não inventa: some com o dado.
 */

import { getTenantConfig } from '@/infra/config/tenant'
import { MainLayout } from '@/presentation/layouts/MainLayout'
import Link from 'next/link'

interface SobreContent {
  eyebrow: string
  title: string
  description: string
  /** Corpo institucional. Estava fixo no JSX como o texto da Abyara, então todo
   *  tenant novo publicava o institucional de outra empresa. Agora é por tenant. */
  bodyParagraphs: string[]
  /** Números/dados de destaque. VAZIO esconde a seção — é o caso de um tenant
   *  sem dado confirmado (ver o aviso no topo deste arquivo). */
  stats: { label: string; value: string }[]
  pillars: { title: string; text: string }[]
  processTitle: string
  steps: { year: string; text: string }[]
  ctaTitle: string
  ctaText: string
  ctaHref: string
  ctaLabel: string
}

/**
 * Texto institucional OFICIAL da Abyara — cópia literal da página "A Abyara" do
 * abyara.com.br (conferido 06/08/2026). É o texto da empresa, então vale pros
 * dois sites (Lançamentos e Prontos). Antes daqui havia só texto de marketing
 * genérico escrito por nós; isto é o conteúdo real.
 *
 * ⚠️ Não editar por conta própria: é comunicação institucional aprovada.
 */
const INSTITUCIONAL_ABYARA: string[] = [
  'A Abyara se caracteriza pela ousadia, criatividade e diferenciação na condução de seus projetos. Essa postura faz com que tenha crescimento e reconhecimento do mercado imobiliário. Ao longo de seus 30 anos a Abyara se orgulha de participar de ponta a ponta dos processos de seus clientes, apresentando um modelo único no segmento de incorporação. Através deste modelo de negócios a empresa tem como foco conquistar e encantar seus clientes. Adquirindo em sua carteira grandes sucessos e lançamentos do mercado imobiliário e trabalhando com as maiores incorporadoras do Brasil e grandes grupos estrangeiros.',
  'Conta com uma das mais completas estruturas organizacionais do Brasil para planejamento e operações de vendas. Equipes preparadas para atendimento ao mercado e estratégias empresariais para tornar sua força de vendas ainda mais especializada na comercialização de empreendimentos em São Paulo. Contando também com um backoffice robusto para suporte ao volume de negócios gerados. O presente da Abyara passa pela transformação digital que a marca executa, acompanhando as principais estratégias e ferramentas do mercado mundial, aplicando à sua realidade as melhores práticas para geração de negócios e faturamento. Enxergamos no hoje o sucesso do futuro, através de uma gestão focada em resultados, mas também nas pessoas, compreendendo que o nosso maior bem é o material humano que dispomos para transformar sonhos em realidade.',
  'Estamos prontos para o futuro, respeitando três décadas de aprendizado e o que desenvolvemos até hoje como empresa. Sabendo que ainda há muito a percorrer, mas estamos preparados para encarar todos os desafios, pois temos expertise no segmento imobiliário e na relação com nossos clientes.',
]

const ABYARA_CONTENT: SobreContent = {
  eyebrow: 'Sobre nós',
  title: 'Abyara 30 anos',
  description:
    'Encontre o imóvel ideal com a Abyara. Lançamentos e imóveis prontos em São Paulo, com atendimento consultivo para cada etapa da sua busca.',
  bodyParagraphs: INSTITUCIONAL_ABYARA,
  stats: [
    { label: 'Anos de mercado', value: '30' },
    { label: 'Atendimento lançamentos', value: '(11) 5056-5456' },
    { label: 'Atendimento prontos', value: '(11) 93623-4217' },
    { label: 'CRECI', value: '42766-J' },
  ],
  pillars: [
    {
      title: 'Atendimento',
      text: 'Orientação próxima para entender momento de compra, perfil do imóvel e região desejada.',
    },
    {
      title: 'Portfólio',
      text: 'Opções de lançamentos e imóveis prontos em São Paulo, com busca por perfil, localização e características.',
    },
    {
      title: 'Confiança',
      text: 'Comunicação clara, canais oficiais de atendimento e apoio de uma marca reconhecida no mercado imobiliário.',
    },
  ],
  processTitle: 'Como trabalhamos',
  steps: [
    {
      year: 'Busca',
      text: 'Você filtra por interesse, tipo de imóvel, localização, metragem, dormitórios e faixa de preço.',
    },
    {
      year: 'Atendimento',
      text: 'A equipe entende sua necessidade e indica opções compatíveis com seu momento.',
    },
    {
      year: 'Escolha',
      text: 'Você compara oportunidades, tira dúvidas e agenda os próximos passos com suporte especializado.',
    },
  ],
  ctaTitle: 'Pronto para encontrar seu imóvel?',
  ctaText:
    'Nossa equipe está pronta para te ajudar a encontrar a melhor opção.',
  ctaHref: '/busca',
  ctaLabel: 'Buscar imóveis',
}

const PRONTOS_CONTENT: SobreContent = {
  eyebrow: 'Sobre a Abyara Prontos',
  title: 'Imóveis prontos para morar com atendimento Abyara',
  description:
    'A Abyara Prontos reúne imóveis para compra e locação em São Paulo e no ABC, com atendimento dedicado para encontrar o melhor negócio para você.',
  bodyParagraphs: INSTITUCIONAL_ABYARA,
  stats: [
    { label: 'CRECI', value: '42766-J' },
    { label: 'Matriz', value: 'Moema' },
    { label: 'WhatsApp Prontos', value: '(11) 93623-4217' },
    { label: 'Atuação', value: 'SP e ABC' },
  ],
  pillars: [
    {
      title: 'Curadoria',
      text: 'Imóveis prontos selecionados para quem quer comprar, vender ou alugar com mais segurança.',
    },
    {
      title: 'Atendimento humano',
      text: 'A May e a equipe comercial ajudam a entender sua busca e aproximar você das opções mais aderentes.',
    },
    {
      title: 'Transparência',
      text: 'Informações claras sobre localização, metragem, valores e disponibilidade para apoiar sua decisão.',
    },
  ],
  processTitle: 'Como funciona',
  steps: [
    {
      year: 'Busca',
      text: 'Você pesquisa imóveis prontos por região, finalidade, tipo, preço e características.',
    },
    {
      year: 'Contato',
      text: 'O atendimento de Prontos recebe sua intenção e direciona a conversa pelo canal adequado.',
    },
    {
      year: 'Visita',
      text: 'A equipe ajuda a avançar para visita, proposta ou avaliação do imóvel anunciado.',
    },
  ],
  ctaTitle: 'Vamos encontrar o melhor negócio?',
  ctaText:
    'Veja imóveis prontos disponíveis ou fale com a equipe da Abyara Prontos.',
  ctaHref: '/busca',
  ctaLabel: 'Ver imóveis prontos',
}

/**
 * Institucional do portal LAIK (white-label).
 *
 * ⚠️ REGRA DESTE ARQUIVO (ver o cabeçalho): número novo só entra com fonte
 * confirmada. Aqui NÃO há `stats` — a Laik não tem, neste repo, nenhum dado de
 * mercado verificado (imóveis vendidos, clientes, unidades, VGV, CRECI). A
 * seção some sozinha quando `stats` está vazio. O texto abaixo descreve o
 * PRODUTO, que é verificável olhando o site, e não afirma história de empresa.
 */
const LAIK_CONTENT: SobreContent = {
  eyebrow: 'Sobre o portal',
  title: 'Tecnologia para encontrar o imóvel certo',
  description:
    'Um portal de imóveis com busca por perfil, atendimento assistido por IA e acompanhamento até a visita.',
  bodyParagraphs: [
    'O portal reúne o catálogo de imóveis em um só lugar e organiza a busca pelo que a pessoa realmente procura: região, tipo, metragem, dormitórios e faixa de preço. Em vez de uma lista longa para filtrar à mão, a proposta é chegar rápido a um conjunto pequeno de opções que fazem sentido.',
    'O atendimento começa pela Laik, a assistente de IA do portal. Ela entende a busca em linguagem natural, sugere imóveis do catálogo e responde dúvidas sobre localização e características. Quando a conversa amadurece e vira intenção real de negócio, ela passa o contato para uma pessoa do time comercial — a IA qualifica, o humano fecha.',
    'A base de imóveis e o conteúdo das páginas são administrados por um painel próprio, com cadastro, fotos, vídeo e curadoria dos destaques. É o mesmo portal que já roda em produção para clientes, servido a partir de uma única base de código.',
  ],
  stats: [],
  pillars: [
    {
      title: 'Busca por perfil',
      text: 'Filtros por região, tipo de imóvel, metragem, dormitórios e faixa de preço, sobre o catálogo real.',
    },
    {
      title: 'Atendimento com IA',
      text: 'A Laik conversa em linguagem natural, indica imóveis do catálogo e passa para o time comercial quando vira negócio.',
    },
    {
      title: 'Painel próprio',
      text: 'Catálogo, fotos, vídeos, banners e destaques da home administrados pelo time, sem depender de terceiro.',
    },
  ],
  processTitle: 'Como funciona',
  steps: [
    {
      year: 'Busca',
      text: 'Você filtra por região, tipo de imóvel, metragem, dormitórios e faixa de preço.',
    },
    {
      year: 'Conversa',
      text: 'A Laik entende o que você procura, sugere opções do catálogo e responde suas dúvidas.',
    },
    {
      year: 'Visita',
      text: 'Com a intenção clara, o time comercial assume e organiza os próximos passos.',
    },
  ],
  ctaTitle: 'Vamos encontrar seu imóvel?',
  ctaText:
    'Veja os imóveis disponíveis ou converse com a Laik para receber sugestões.',
  ctaHref: '/busca',
  ctaLabel: 'Buscar imóveis',
}

export function SobrePage() {
  const { tenant } = getTenantConfig()
  // Mapa explícito por tenant. Antes era um ternário `prontos ? ... : ABYARA`, e
  // o "else" fazia qualquer tenant novo publicar o institucional da Abyara.
  const CONTENT_BY_TENANT: Record<string, SobreContent> = {
    abyara: ABYARA_CONTENT,
    prontos: PRONTOS_CONTENT,
    laik: LAIK_CONTENT,
  }
  const content = CONTENT_BY_TENANT[tenant] ?? LAIK_CONTENT

  return (
    <MainLayout>
      <div className="max-w-[1440px] mx-auto px-4 lg:px-8">
        {/* Hero */}
        <section className="py-16 lg:py-24 max-w-3xl">
          <p className="font-manrope text-sm font-semibold uppercase tracking-widest text-[#808080] mb-4">
            {content.eyebrow}
          </p>
          <h1 className="font-manrope text-4xl lg:text-5xl font-bold text-[#1a1a1a] leading-tight mb-6">
            {content.title}
          </h1>
          <p className="font-manrope text-lg text-[#595959] leading-relaxed">
            {content.description}
          </p>
        </section>

        {/* Corpo institucional do tenant (content.bodyParagraphs) */}
        <section className="pb-16 max-w-3xl flex flex-col gap-6">
          {content.bodyParagraphs.map((paragrafo) => (
            <p
              key={paragrafo.slice(0, 40)}
              className="font-manrope text-base text-[#595959] leading-relaxed"
            >
              {paragrafo}
            </p>
          ))}
        </section>

        {/* Stats — some inteira se o tenant não tem dado confirmado, em vez de
            renderizar uma faixa vazia com bordas. */}
        {content.stats.length > 0 && (
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-6 py-12 border-t border-b border-[#f2f2f2]">
            {content.stats.map((stat) => (
              <div key={stat.label} className="text-center lg:text-left">
                <p className="font-manrope text-4xl font-bold text-[#1a1a1a]">
                  {stat.value}
                </p>
                <p className="font-manrope text-sm text-[#808080] mt-1">
                  {stat.label}
                </p>
              </div>
            ))}
          </section>
        )}

        {/* Missão / Visão / Valores */}
        <section className="py-16 grid grid-cols-1 lg:grid-cols-3 gap-8">
          {content.pillars.map((item) => (
            <div
              key={item.title}
              className="p-8 rounded-2xl border border-[#f2f2f2] bg-[#fafafa]"
            >
              <h3 className="font-manrope text-xl font-bold text-[#1a1a1a] mb-3">
                {item.title}
              </h3>
              <p className="font-manrope text-sm text-[#595959] leading-relaxed">
                {item.text}
              </p>
            </div>
          ))}
        </section>

        {/* História */}
        <section className="py-16 border-t border-[#f2f2f2]">
          <h2 className="font-manrope text-3xl font-bold text-[#1a1a1a] mb-12">
            {content.processTitle}
          </h2>
          <div className="relative pl-8 border-l-2 border-[#f2f2f2] flex flex-col gap-10">
            {content.steps.map((item) => (
              <div key={item.year} className="relative">
                <span className="absolute -left-[2.65rem] top-1 w-5 h-5 rounded-full bg-[var(--marca)] border-4 border-white" />
                <p className="font-manrope text-xs font-bold uppercase tracking-widest text-[var(--marca)] mb-1">
                  {item.year}
                </p>
                <p className="font-manrope text-base text-[#595959]">
                  {item.text}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="py-16 border-t border-[#f2f2f2]">
          <div className="rounded-2xl bg-[var(--marca)] px-8 py-12 text-center lg:text-left flex flex-col lg:flex-row items-center justify-between gap-6">
            <div>
              <h3 className="font-manrope text-2xl font-bold text-white mb-2">
                {content.ctaTitle}
              </h3>
              <p className="font-manrope text-sm text-white/70">
                {content.ctaText}
              </p>
            </div>
            <Link
              href={content.ctaHref}
              className="flex-shrink-0 px-8 py-4 bg-white text-[var(--marca)] font-manrope font-bold text-base rounded-2xl hover:bg-white/90 transition-colors"
            >
              {content.ctaLabel}
            </Link>
          </div>
        </section>
      </div>
    </MainLayout>
  )
}
