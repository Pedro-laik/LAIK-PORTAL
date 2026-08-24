'use client'

/**
 * Página comemorativa "30 anos" — recriação da landing 30anos.abyara.com.br
 * dentro do portal, no layout novo (pedido do Ygor, 13/08/2026). Vale pros dois
 * tenants (Lançamentos e Prontos): o conteúdo é institucional da marca.
 *
 * Todo o texto abaixo é cópia literal da landing publicada em
 * https://30anos.abyara.com.br/ (conferido 13/08/2026) — nada foi escrito por
 * nós. Regra do projeto (ver SobrePage.tsx): número/afirmação nova só entra com
 * fonte confirmada pela Abyara.
 */

import { MainLayout } from '@/presentation/layouts/MainLayout'
import Link from 'next/link'

// Vídeo de 79 MB — grande demais pro repo/imagem Docker; servido pelo R2 do
// site (subido 13/08/2026; link também registrado em ABY-SITE.config,
// key 'video_30_anos').
const VIDEO_URL =
  'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/videos/abyara-30-anos-v3-1080p.mp4'

// Logos baixados da própria landing (public/30-anos/logos/).
const PARCEIROS: { arquivo: string; nome: string }[] = [
  { arquivo: 'afonso-franca.png', nome: 'Afonso França' },
  { arquivo: 'artz.png', nome: 'Artz' },
  { arquivo: 'azbec.png', nome: 'Azbec' },
  { arquivo: 'benx.png', nome: 'Benx' },
  { arquivo: 'canpus.png', nome: 'Canpus' },
  { arquivo: 'cp.png', nome: 'CP' },
  { arquivo: 'cyrela.png', nome: 'Cyrela' },
  { arquivo: 'eztec.png', nome: 'Eztec' },
  { arquivo: 'filippo.png', nome: 'Filippo' },
  { arquivo: 'habitram.png', nome: 'Habitram' },
  { arquivo: 'hines.png', nome: 'Hines' },
  { arquivo: 'ksm.png', nome: 'KSM' },
  { arquivo: 'lindeberg.png', nome: 'Lindenberg' },
  { arquivo: 'living.png', nome: 'Living' },
  { arquivo: 'magik.png', nome: 'Magik' },
  { arquivo: 'mpd.png', nome: 'MPD' },
  { arquivo: 'planik.png', nome: 'Planik' },
  { arquivo: 'rofer.png', nome: 'Rofer' },
  { arquivo: 'shpais.png', nome: 'SHPais' },
]

const SERVICOS: { title: string; text: string }[] = [
  {
    title: 'Consultoria Especializada',
    text: 'Oferecemos consultoria especializada para incorporadores, com estratégias personalizadas que potencializam as vendas dos empreendimentos. Nosso time atua com foco em resultados, garantindo agilidade, eficiência e máxima valorização e rentabilidade dos projetos.',
  },
  {
    title: 'Equipe Qualificada',
    text: 'Equipe de vendas altamente especializada, qualificada e apaixonada em realizar sonhos. Atuamos no mercado imobiliário com o compromisso de oferecer um atendimento personalizado e eficaz — sempre focado em entender as reais necessidades de cada cliente.',
  },
  {
    title: 'Gestão Completa',
    text: 'Oferecemos gestão completa, desde a compra do terreno e pesquisa de mercado até o marketing, vendas e pós-vendas. Atuamos com estratégia, eficiência e foco em resultados em todas as etapas do projeto e para todos os nossos parceiros e clientes finais.',
  },
]

const LIDERES: { foto: string; nome: string; cargo: string; texto: string }[] = [
  {
    foto: '/30-anos/bruno.jpg',
    nome: 'Bruno Vivanco',
    cargo: 'Sócio Diretor',
    texto:
      'Bruno iniciou sua trajetória na Abyara na área de vendas e ao longo dos anos destacou-se pela capacidade de identificar oportunidades estratégicas e implementar processos que contribuíram para o crescimento da empresa. Em 2023 assumiu a posição de sócio-diretor, liderando a área de desenvolvimento e novos negócios.',
  },
  {
    foto: '/30-anos/caetano.jpg',
    nome: 'Caetano Capano',
    cargo: 'Sócio Diretor',
    texto:
      'Caetano iniciou na Abyara na área de vendas, com foco em gestão comercial. Com ampla experiência no relacionamento com clientes e no desenvolvimento de estratégias comerciais, é responsável por liderar as equipes de vendas de alta performance da empresa. Em 2023 assumiu a posição de sócio-diretor, liderando a área comercial e vendas.',
  },
]

export function TrintaAnosPage() {
  return (
    <MainLayout>
      <div className="max-w-[1440px] mx-auto px-4 lg:px-8">
        {/* Hero */}
        <section className="py-16 lg:py-24 text-center max-w-3xl mx-auto">
          <div className="flex items-center justify-center gap-4 mb-4">
            <span className="hidden sm:block h-px w-16 bg-[#d8d8d8]" />
            <p className="font-manrope text-sm font-semibold uppercase tracking-widest text-[#808080]">
              Tradição e excelência
            </p>
            <span className="hidden sm:block h-px w-16 bg-[#d8d8d8]" />
          </div>
          <h1 className="font-manrope text-4xl lg:text-5xl font-bold text-[#1a1a1a] leading-tight mb-6">
            30 Anos de História
          </h1>
          <p className="font-manrope text-lg text-[#595959] leading-relaxed mb-8">
            Três décadas construindo sonhos e transformando vidas. Celebramos
            nossa trajetória de sucesso com orgulho e gratidão, sempre mantendo
            o compromisso com a qualidade e inovação que nos tornaram referência
            no mercado imobiliário.
          </p>
          <p className="font-manrope text-3xl font-bold text-[#1B3A6B]">
            1995 <span className="text-[#d8d8d8] font-normal mx-2">—</span> 2025
          </p>
        </section>

        {/* Vídeo comemorativo */}
        <section className="pb-16">
          <h2 className="font-manrope text-3xl font-bold text-[#1a1a1a] mb-8 text-center">
            Vídeo Comemorativo
          </h2>
          {/* aspect-video fixo: sem ele o bloco dimensionava pelo poster (foto em
              outra proporção) e "encolhia" pro 16:9 do vídeo ao dar play
              (feedback do Ygor, 13/08). */}
          <div className="max-w-4xl mx-auto rounded-3xl overflow-hidden bg-[#1a1a1a] aspect-video">
            <video
              className="w-full h-full object-contain"
              controls
              preload="metadata"
              poster="/aby-30anos-nova.jpg"
            >
              <source src={VIDEO_URL} type="video/mp4" />
              Seu navegador não suporta vídeo HTML5.
            </video>
          </div>
        </section>

        {/* Nossa equipe */}
        <section className="py-16 border-t border-[#f2f2f2]">
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="font-manrope text-3xl font-bold text-[#1a1a1a] mb-3">
              Nossa Equipe
            </h2>
            <p className="font-manrope text-base text-[#595959] mb-8">
              Time Abyara: Gestores, Corretores e Backoffice. A força de uma
              equipe que faz história
            </p>
          </div>
          <img
            src="/30-anos/equipe.jpg"
            alt="Equipe Abyara reunida"
            className="w-full max-w-5xl mx-auto rounded-3xl mb-8"
            loading="lazy"
          />
          <p className="font-manrope text-base text-[#595959] leading-relaxed max-w-3xl mx-auto text-center">
            Celebrar 30 anos é celebrar histórias. Ao longo de três décadas
            construímos uma trajetória marcada por confiança, resultados e
            grandes parcerias. Agradecemos aos nossos clientes incorporadores,
            que nos escolheram como ponte entre os seus projetos e o mercado.
            Aos clientes compradores, que confiaram em nosso trabalho para
            realizar sonhos e investimentos. E a todo time Abyara que representa
            com dedicação e excelência todos os dias, os valores da nossa marca.
            Em 2025 conquistamos novamente o Top Imobiliário e alcançamos assim
            27 premiações consecutivas. Um reconhecimento ao trabalho de uma
            equipe que faz história.
          </p>
        </section>

        {/* Parceiros (marquee infinito, mesmo padrão de keyframes inline do
            FeaturedCarousel) */}
        <section className="py-16 border-t border-[#f2f2f2]">
          <h2 className="font-manrope text-3xl font-bold text-[#1a1a1a] mb-10 text-center">
            Nossos principais parceiros
          </h2>
          <style>{
            '@keyframes ta-marquee{from{transform:translateX(0)}to{transform:translateX(-50%)}}'
          }</style>
          <div className="relative overflow-hidden">
            <div className="flex w-max items-center gap-14 animate-[ta-marquee_50s_linear_infinite] hover:[animation-play-state:paused]">
              {[...PARCEIROS, ...PARCEIROS].map((p, i) => (
                <img
                  // A lista é duplicada pro loop ser contínuo — o índice diferencia as cópias.
                  key={`${p.arquivo}-${i}`}
                  src={`/30-anos/logos/${p.arquivo}`}
                  alt={p.nome}
                  title={p.nome}
                  className="h-14 w-auto object-contain"
                  loading="lazy"
                />
              ))}
            </div>
          </div>
        </section>

        {/* Serviços */}
        <section className="py-16 border-t border-[#f2f2f2] grid grid-cols-1 lg:grid-cols-3 gap-8">
          {SERVICOS.map((item) => (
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

        {/* Líderes */}
        <section className="py-16 border-t border-[#f2f2f2]">
          <h2 className="font-manrope text-3xl font-bold text-[#1a1a1a] mb-12 text-center">
            Nossos Líderes
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {LIDERES.map((lider) => (
              <div
                key={lider.nome}
                className="p-8 rounded-2xl border border-[#f2f2f2] bg-[#fafafa] text-center"
              >
                <img
                  src={lider.foto}
                  alt={lider.nome}
                  className="w-32 h-32 rounded-full object-cover mx-auto mb-4"
                  loading="lazy"
                />
                <p className="font-manrope text-xl font-bold text-[#1a1a1a]">
                  {lider.nome}
                </p>
                <p className="font-manrope text-sm font-semibold uppercase tracking-widest text-[#1B3A6B] mt-1 mb-4">
                  {lider.cargo}
                </p>
                <p className="font-manrope text-sm text-[#595959] leading-relaxed text-left">
                  {lider.texto}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* CTA — em vez de duplicar os formulários da landing, aponta pro
            Fale conosco do portal (que já grava lead por tenant) */}
        <section className="py-16 border-t border-[#f2f2f2]">
          <div className="rounded-2xl bg-[#1B3A6B] px-8 py-12 text-center lg:text-left flex flex-col lg:flex-row items-center justify-between gap-6">
            <div>
              <h3 className="font-manrope text-2xl font-bold text-white mb-2">
                Faça parte dessa história
              </h3>
              <p className="font-manrope text-sm text-white/70">
                Cliente, incorporador ou corretor: fale com a gente e receba um
                atendimento personalizado.
              </p>
            </div>
            <Link
              href="/contato"
              className="flex-shrink-0 px-8 py-4 bg-white text-[#1B3A6B] font-manrope font-bold text-base rounded-2xl hover:bg-white/90 transition-colors"
            >
              Fale conosco
            </Link>
          </div>
        </section>
      </div>
    </MainLayout>
  )
}
