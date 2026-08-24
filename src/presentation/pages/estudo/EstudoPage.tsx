'use client'

import { useState } from 'react'

// ─── GDS Brand Colors ─────────────────────────────────────────────────────────
// Primary dark green  : #1a5c2e
// Primary green       : #2a7c3f
// Bright green (CTA)  : #3aaa5c
// Light green tint    : #eaf5ed
// ─────────────────────────────────────────────────────────────────────────────

// ─── GDS Logo SVG ─────────────────────────────────────────────────────────────
const GDSLogo = ({ size = 56 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 56 56" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="56" height="56" rx="8" fill="#eaf5ed" />
    {/* Building silhouette */}
    <rect x="10" y="28" width="16" height="18" rx="1" fill="#2a7c3f" />
    <rect x="30" y="18" width="16" height="28" rx="1" fill="#1a5c2e" />
    {/* Windows */}
    <rect x="13" y="32" width="4" height="4" rx="0.5" fill="white" opacity="0.8" />
    <rect x="20" y="32" width="4" height="4" rx="0.5" fill="white" opacity="0.8" />
    <rect x="13" y="39" width="4" height="4" rx="0.5" fill="white" opacity="0.8" />
    <rect x="20" y="39" width="4" height="4" rx="0.5" fill="white" opacity="0.8" />
    <rect x="33" y="22" width="4" height="4" rx="0.5" fill="white" opacity="0.8" />
    <rect x="40" y="22" width="4" height="4" rx="0.5" fill="white" opacity="0.8" />
    <rect x="33" y="30" width="4" height="4" rx="0.5" fill="white" opacity="0.8" />
    <rect x="40" y="30" width="4" height="4" rx="0.5" fill="white" opacity="0.8" />
    <rect x="33" y="38" width="4" height="4" rx="0.5" fill="white" opacity="0.8" />
    <rect x="40" y="38" width="4" height="4" rx="0.5" fill="white" opacity="0.8" />
    {/* Roof triangle */}
    <polygon points="28,8 48,20 28,20" fill="#3aaa5c" />
  </svg>
)

// ─── Data ─────────────────────────────────────────────────────────────────────
const MARKETING_STEPS = [
  {
    icon: '📸',
    title: 'Fotos e Vídeos Profissionais',
    desc: 'Produção de fotos em alta resolução, vídeo tour e drone para valorizar cada detalhe do imóvel.',
  },
  {
    icon: '🌐',
    title: 'Portal GDS Imóveis',
    desc: 'Destaque premium no portal próprio da GDS com vitrine exclusiva e posicionamento destacado.',
  },
  {
    icon: '🏠',
    title: 'Principais Portais do Brasil',
    desc: 'Divulgação em VivaReal, ZAP Imóveis, OLX, Imovelweb e outros grandes portais imobiliários.',
  },
  {
    icon: '📧',
    title: 'E-mail Marketing',
    desc: 'Envio segmentado para nossa base de mais de 8.000 compradores cadastrados e ativos.',
  },
  {
    icon: '📱',
    title: 'Redes Sociais',
    desc: 'Publicações estratégicas no Instagram, Facebook e YouTube, alcançando o perfil certo de comprador.',
  },
  {
    icon: '🎯',
    title: 'Anúncios Patrocinados',
    desc: 'Campanhas pagas no Google, Meta Ads e portais para ampliar o alcance além da nossa base.',
  },
  {
    icon: '🪧',
    title: 'Placa no Imóvel',
    desc: 'Placa de captação exclusiva GDS Imóveis com QR Code de contato direto com o corretor.',
  },
  {
    icon: '📰',
    title: 'Materiais Impressos',
    desc: 'Flyers personalizados, anúncios em revistas imobiliárias regionais e panfletos de alto padrão.',
  },
  {
    icon: '🏡',
    title: 'Open House',
    desc: 'Evento exclusivo para apresentação do imóvel a compradores qualificados com agendamento prévio.',
  },
]

const COMPARABLE_PROPERTIES = [
  {
    id: 1,
    address: 'Av. Beira Mar, Praia do Canto',
    area: 72,
    bedrooms: 3,
    bathrooms: 2,
    parking: 2,
    year: 2015,
    price: 520000,
    status: 'Vendido',
    statusColor: '#2a7c3f',
  },
  {
    id: 2,
    address: 'Rua Joaquim Lírio, Praia do Canto',
    area: 68,
    bedrooms: 3,
    bathrooms: 2,
    parking: 1,
    year: 2013,
    price: 490000,
    status: 'Vendido',
    statusColor: '#2a7c3f',
  },
  {
    id: 3,
    address: 'Rua Henrique Moscoso, Vila Velha',
    area: 75,
    bedrooms: 3,
    bathrooms: 2,
    parking: 2,
    year: 2018,
    price: 560000,
    status: 'À venda',
    statusColor: '#d97706',
  },
  {
    id: 4,
    address: 'Rua Sete de Setembro, Centro',
    area: 65,
    bedrooms: 2,
    bathrooms: 1,
    parking: 1,
    year: 2011,
    price: 420000,
    status: 'Vendido',
    statusColor: '#2a7c3f',
  },
  {
    id: 5,
    address: 'Av. César Hilal, Jardim da Penha',
    area: 80,
    bedrooms: 3,
    bathrooms: 2,
    parking: 2,
    year: 2020,
    price: 610000,
    status: 'À venda',
    statusColor: '#d97706',
  },
]

const PROPERTY = {
  address: 'Rua das Amendoeiras, 147 — Jardim da Penha, Vitória/ES',
  year: 2016,
  area: 70,
  bedrooms: 3,
  bathrooms: 2,
  parking: 2,
  infrastructure: 'Completa',
  condition: 'Bom',
  furnished: 'Semi-mobiliado',
  view: 'Sim',
}

const MARKET_PRICE = 545000
const COMPETITIVE_PRICE = 519000

// ─── Sub-components ───────────────────────────────────────────────────────────

const SectionTitle = ({ children }: { children: React.ReactNode }) => (
  <h2 className="text-2xl sm:text-3xl font-bold text-[#1a5c2e] mb-2">{children}</h2>
)

const SectionSubtitle = ({ children }: { children: React.ReactNode }) => (
  <p className="text-[#595959] text-base mb-8">{children}</p>
)

const Divider = () => <div className="h-px bg-[#e0ede4] my-10" />

const formatCurrency = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })

// ─── Sections ─────────────────────────────────────────────────────────────────

const Header = ({ onSendEmail }: { onSendEmail: () => void }) => (
  <header className="sticky top-0 z-50 bg-white border-b border-[#e0ede4] shadow-sm">
    <div className="max-w-[1440px] mx-auto px-4 lg:px-8 h-16 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <GDSLogo size={40} />
        <div className="leading-tight">
          <p className="font-bold text-[#1a5c2e] text-base tracking-wide">GDS</p>
          <p className="text-[10px] font-semibold text-[#2a7c3f] tracking-[0.15em] -mt-0.5">IMÓVEIS</p>
        </div>
      </div>
      <button
        type="button"
        onClick={onSendEmail}
        className="bg-[#2a7c3f] hover:bg-[#1a5c2e] text-white text-sm font-semibold px-5 py-2 rounded-lg transition-colors"
      >
        Receber por e-mail
      </button>
    </div>
  </header>
)

const HeroSection = () => (
  <section
    className="relative w-full min-h-[380px] flex items-end"
    style={{
      backgroundImage:
        'linear-gradient(to bottom, rgba(26,92,46,0.72) 0%, rgba(26,92,46,0.55) 60%, rgba(26,92,46,0.9) 100%), url("https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=1600&q=80")',
      backgroundSize: 'cover',
      backgroundPosition: 'center',
    }}
  >
    <div className="max-w-[1440px] mx-auto px-4 lg:px-8 pb-12 pt-20 w-full">
      <p className="text-[#a8e6b8] font-semibold text-sm uppercase tracking-widest mb-2">
        Estudo de Mercado Personalizado
      </p>
      <h1 className="text-4xl sm:text-5xl font-bold text-white mb-3">
        Olá, <span className="text-[#7dd99a]">Mirian</span> 👋
      </h1>
      <p className="text-white/80 text-lg max-w-xl">
        Preparamos uma análise completa do mercado imobiliário para posicionar seu imóvel de forma
        estratégica e garantir a melhor proposta.
      </p>
    </div>
  </section>
)

const BrokerProfile = () => (
  <section className="max-w-[1440px] mx-auto px-4 lg:px-8 py-12">
    <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 bg-[#eaf5ed] rounded-2xl p-6 sm:p-8">
      {/* Avatar */}
      <div
        className="w-24 h-24 rounded-full flex-shrink-0 border-4 border-[#2a7c3f] bg-[#2a7c3f] flex items-center justify-center text-white text-3xl font-bold"
      >
        C
      </div>
      <div className="flex-1 text-center sm:text-left">
        <p className="text-[#2a7c3f] text-sm font-semibold uppercase tracking-wider mb-1">Seu Corretor</p>
        <h3 className="text-2xl font-bold text-[#1a5c2e] mb-1">Carlos Andrade</h3>
        <p className="text-[#595959] text-sm mb-3">CRECI-ES 42.891 · GDS Imóveis — Vitória/ES</p>
        <div className="flex flex-wrap justify-center sm:justify-start gap-3">
          <a
            href="https://wa.me/5511991653010"
            className="inline-flex items-center gap-2 bg-[#2a7c3f] hover:bg-[#1a5c2e] text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" />
              <path d="M12 0C5.373 0 0 5.373 0 12c0 2.124.554 4.118 1.526 5.845L.057 23.882l6.194-1.624A11.945 11.945 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.856 0-3.593-.484-5.112-1.33l-.366-.21-3.678.965.977-3.579-.234-.38A10 10 0 012 12C2 6.477 6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z" />
            </svg>
            WhatsApp
          </a>
          <a
            href="tel:+5511991653010"
            className="inline-flex items-center gap-2 border border-[#2a7c3f] text-[#2a7c3f] hover:bg-[#eaf5ed] px-4 py-2 rounded-lg text-sm font-semibold transition-colors"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 10.8 19.79 19.79 0 01.01 2.18 2 2 0 012 0h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L6.09 7.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z" />
            </svg>
            (11) 99165-3010
          </a>
        </div>
      </div>
      {/* Stats */}
      <div className="flex sm:flex-col gap-4 sm:gap-3 sm:border-l sm:border-[#c2dfc8] sm:pl-6">
        {[
          { value: '12+', label: 'Anos no mercado' },
          { value: '340+', label: 'Imóveis vendidos' },
          { value: '98%', label: 'Satisfação' },
        ].map((s) => (
          <div key={s.label} className="text-center">
            <p className="text-2xl font-bold text-[#1a5c2e]">{s.value}</p>
            <p className="text-xs text-[#595959]">{s.label}</p>
          </div>
        ))}
      </div>
    </div>
  </section>
)

const GDSStats = () => (
  <section className="bg-[#1a5c2e] text-white py-14">
    <div className="max-w-[1440px] mx-auto px-4 lg:px-8">
      <div className="text-center mb-10">
        <p className="text-[#7dd99a] font-semibold text-sm uppercase tracking-widest mb-2">Por que a GDS?</p>
        <h2 className="text-3xl font-bold">A imobiliária que mais cresce em Vitória</h2>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
        {[
          { value: '12+', label: 'Anos de experiência' },
          { value: '5.000+', label: 'Imóveis negociados' },
          { value: '8.000+', label: 'Compradores ativos' },
          { value: '1', label: 'Imóvel vendido por dia' },
        ].map((s) => (
          <div key={s.label} className="text-center bg-white/10 rounded-xl py-6 px-3">
            <p className="text-4xl font-bold text-[#7dd99a] mb-1">{s.value}</p>
            <p className="text-white/80 text-sm">{s.label}</p>
          </div>
        ))}
      </div>
    </div>
  </section>
)

const MarketingPlan = () => {
  const [expanded, setExpanded] = useState<number | null>(null)
  return (
    <section className="max-w-[1440px] mx-auto px-4 lg:px-8 py-14">
      <SectionTitle>Plano de Marketing Exclusivo</SectionTitle>
      <SectionSubtitle>
        9 passos estratégicos para vender seu imóvel com velocidade e pelo melhor valor.
      </SectionSubtitle>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {MARKETING_STEPS.map((step, i) => (
          <button
            key={step.title}
            type="button"
            onClick={() => setExpanded(expanded === i ? null : i)}
            className="text-left bg-[#eaf5ed] hover:bg-[#d5edda] border border-[#c2dfc8] rounded-xl p-5 transition-colors group"
          >
            <div className="flex items-start gap-3">
              <span className="text-2xl flex-shrink-0">{step.icon}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-[#1a5c2e] text-sm leading-snug">{step.title}</p>
                  <span className="text-[#2a7c3f] font-bold text-xs flex-shrink-0">
                    {expanded === i ? '▲' : '▼'}
                  </span>
                </div>
                <p className="text-xs font-medium text-[#2a7c3f] mt-0.5">Passo {i + 1}</p>
                {expanded === i && (
                  <p className="text-[#444] text-xs mt-2 leading-relaxed border-t border-[#c2dfc8] pt-2">
                    {step.desc}
                  </p>
                )}
              </div>
            </div>
          </button>
        ))}
      </div>
    </section>
  )
}

const PropertyDetails = () => (
  <section className="bg-[#f7fcf8] py-14">
    <div className="max-w-[1440px] mx-auto px-4 lg:px-8">
      <SectionTitle>Imóvel Analisado</SectionTitle>
      <SectionSubtitle>Características do imóvel que será avaliado no estudo de mercado.</SectionSubtitle>
      <div className="bg-white rounded-2xl border border-[#e0ede4] overflow-hidden shadow-sm">
        <div
          className="h-48 bg-cover bg-center relative"
          style={{
            backgroundImage:
              'url("https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=900&q=80")',
          }}
        >
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
          <div className="absolute bottom-4 left-4">
            <p className="text-white font-semibold text-sm">{PROPERTY.address}</p>
          </div>
        </div>
        <div className="p-6 grid grid-cols-2 sm:grid-cols-4 gap-y-5">
          {[
            { label: 'Área útil', value: `${PROPERTY.area} m²` },
            { label: 'Quartos', value: PROPERTY.bedrooms },
            { label: 'Banheiros', value: PROPERTY.bathrooms },
            { label: 'Vagas', value: PROPERTY.parking },
            { label: 'Ano de construção', value: PROPERTY.year },
            { label: 'Infraestrutura', value: PROPERTY.infrastructure },
            { label: 'Estado', value: PROPERTY.condition },
            { label: 'Mobília', value: PROPERTY.furnished },
          ].map((item) => (
            <div key={item.label}>
              <p className="text-xs text-[#888] font-medium">{item.label}</p>
              <p className="font-semibold text-[#1a5c2e] text-base">{item.value}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  </section>
)

const ComparableTable = () => (
  <section className="max-w-[1440px] mx-auto px-4 lg:px-8 py-14">
    <SectionTitle>Análise Comparativa de Mercado</SectionTitle>
    <SectionSubtitle>
      Imóveis semelhantes analisados para embasar a precificação ideal do seu imóvel.
    </SectionSubtitle>
    <div className="overflow-x-auto rounded-xl border border-[#e0ede4] shadow-sm">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-[#1a5c2e] text-white">
            {['Endereço', 'Área', 'Quartos', 'Vagas', 'Ano', 'Preço', 'Preço/m²', 'Status'].map(
              (h) => (
                <th key={h} className="py-3 px-4 text-left font-semibold whitespace-nowrap">
                  {h}
                </th>
              ),
            )}
          </tr>
        </thead>
        <tbody>
          {COMPARABLE_PROPERTIES.map((p, i) => (
            <tr
              key={p.id}
              className={`border-b border-[#e0ede4] ${i % 2 === 0 ? 'bg-white' : 'bg-[#f7fcf8]'}`}
            >
              <td className="py-3 px-4 font-medium text-[#333] max-w-[200px]">{p.address}</td>
              <td className="py-3 px-4 text-[#595959]">{p.area} m²</td>
              <td className="py-3 px-4 text-[#595959]">{p.bedrooms}</td>
              <td className="py-3 px-4 text-[#595959]">{p.parking}</td>
              <td className="py-3 px-4 text-[#595959]">{p.year}</td>
              <td className="py-3 px-4 font-semibold text-[#1a5c2e]">{formatCurrency(p.price)}</td>
              <td className="py-3 px-4 text-[#595959]">
                {formatCurrency(Math.round(p.price / p.area))}/m²
              </td>
              <td className="py-3 px-4">
                <span
                  className="inline-block px-2 py-0.5 rounded-full text-white text-xs font-semibold"
                  style={{ backgroundColor: p.statusColor }}
                >
                  {p.status}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    <p className="text-xs text-[#888] mt-3">
      * Dados extraídos de transações e anúncios recentes na região de Vitória/ES.
    </p>
  </section>
)

const PriceRecommendation = () => (
  <section className="bg-[#1a5c2e] py-16">
    <div className="max-w-[1440px] mx-auto px-4 lg:px-8">
      <div className="text-center mb-10">
        <p className="text-[#7dd99a] font-semibold text-sm uppercase tracking-widest mb-2">
          Resultado do Estudo
        </p>
        <h2 className="text-3xl font-bold text-white">Precificação Recomendada</h2>
        <p className="text-white/70 mt-2 max-w-lg mx-auto">
          Com base na análise de imóveis comparáveis e características do seu imóvel.
        </p>
      </div>
      <div className="grid sm:grid-cols-2 gap-6">
        {/* Market Price */}
        <div className="bg-white rounded-2xl p-8 text-center shadow-lg relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-[#2a7c3f]" />
          <p className="text-[#2a7c3f] font-semibold text-sm uppercase tracking-widest mb-3">
            Preço de Mercado
          </p>
          <p className="text-5xl font-bold text-[#1a5c2e] mb-2">{formatCurrency(MARKET_PRICE)}</p>
          <p className="text-[#888] text-sm mb-5">
            {formatCurrency(Math.round(MARKET_PRICE / PROPERTY.area))}/m² · Alinhado com o mercado
          </p>
          <ul className="text-left text-sm text-[#595959] space-y-2">
            {[
              'Prazo médio de venda: 90 a 120 dias',
              'Perfil de compradores amplo',
              'Margem de negociação: até 4%',
            ].map((t) => (
              <li key={t} className="flex items-start gap-2">
                <span className="text-[#2a7c3f] mt-0.5 flex-shrink-0">✓</span>
                {t}
              </li>
            ))}
          </ul>
        </div>
        {/* Competitive Price */}
        <div className="bg-white rounded-2xl p-8 text-center shadow-lg relative overflow-hidden border-2 border-[#3aaa5c]">
          <div className="absolute top-0 left-0 right-0 h-1 bg-[#3aaa5c]" />
          <div className="absolute top-3 right-3 bg-[#3aaa5c] text-white text-xs font-bold px-2 py-0.5 rounded-full">
            RECOMENDADO
          </div>
          <p className="text-[#3aaa5c] font-semibold text-sm uppercase tracking-widest mb-3">
            Preço Competitivo
          </p>
          <p className="text-5xl font-bold text-[#1a5c2e] mb-2">
            {formatCurrency(COMPETITIVE_PRICE)}
          </p>
          <p className="text-[#888] text-sm mb-5">
            {formatCurrency(Math.round(COMPETITIVE_PRICE / PROPERTY.area))}/m² · Venda mais rápida
          </p>
          <ul className="text-left text-sm text-[#595959] space-y-2">
            {[
              'Prazo médio de venda: 30 a 60 dias',
              'Maior volume de visitas e propostas',
              'Posicionamento atrativo no mercado',
            ].map((t) => (
              <li key={t} className="flex items-start gap-2">
                <span className="text-[#3aaa5c] mt-0.5 flex-shrink-0">✓</span>
                {t}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Warning block */}
      <div className="mt-8 bg-white/10 border border-white/20 rounded-xl p-5 flex gap-4 items-start">
        <span className="text-2xl flex-shrink-0">⚠️</span>
        <div>
          <p className="text-white font-semibold mb-1">O preço correto acelera a venda</p>
          <p className="text-white/70 text-sm">
            Imóveis acima do valor de mercado ficam parados por meses, gerando custos e depreciação.
            Um preço bem posicionado atrai compradores sérios e propostas reais.
          </p>
        </div>
      </div>
    </div>
  </section>
)

const CTASection = ({ onSendEmail }: { onSendEmail: () => void }) => (
  <section className="max-w-[1440px] mx-auto px-4 lg:px-8 py-16 text-center">
    <GDSLogo size={64} />
    <h2 className="text-2xl sm:text-3xl font-bold text-[#1a5c2e] mt-6 mb-3">
      Pronto para vender seu imóvel?
    </h2>
    <p className="text-[#595959] mb-8 max-w-md mx-auto">
      Entre em contato com a GDS Imóveis e dê o próximo passo com quem conhece o mercado de Vitória.
    </p>
    <div className="flex flex-col sm:flex-row gap-3 justify-center">
      <button
        type="button"
        onClick={onSendEmail}
        className="bg-[#2a7c3f] hover:bg-[#1a5c2e] text-white font-semibold px-8 py-3 rounded-xl transition-colors text-sm"
      >
        Receber estudo por e-mail
      </button>
      <a
        href="https://wa.me/5511991653010"
        className="border-2 border-[#2a7c3f] text-[#2a7c3f] hover:bg-[#eaf5ed] font-semibold px-8 py-3 rounded-xl transition-colors text-sm inline-block"
      >
        Falar no WhatsApp
      </a>
    </div>
  </section>
)

const FooterSection = () => (
  <footer className="bg-[#0f3a1d] text-white/70 text-center text-xs py-6">
    <p>© {new Date().getFullYear()} GDS Imóveis · CRECI-ES 042891 · Vitória, ES</p>
    <p className="mt-1">
      Estudo de mercado elaborado por Carlos Andrade para uso exclusivo de Mirian.
    </p>
  </footer>
)

// ─── Email Modal ──────────────────────────────────────────────────────────────
const EmailModal = ({ onClose }: { onClose: () => void }) => {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault()
    if (!email) return
    setSent(true)
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 px-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-8 relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 text-[#888] hover:text-[#333] text-xl leading-none"
        >
          ×
        </button>
        {sent ? (
          <div className="text-center py-4">
            <div className="text-5xl mb-4">✅</div>
            <h3 className="text-xl font-bold text-[#1a5c2e] mb-2">Enviado com sucesso!</h3>
            <p className="text-[#595959] text-sm">
              O estudo de mercado foi enviado para <strong>{email}</strong>.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 bg-[#2a7c3f] text-white font-semibold px-6 py-2 rounded-lg"
            >
              Fechar
            </button>
          </div>
        ) : (
          <>
            <h3 className="text-xl font-bold text-[#1a5c2e] mb-2">Receber por e-mail</h3>
            <p className="text-[#595959] text-sm mb-6">
              Digite seu e-mail para receber este estudo de mercado completo.
            </p>
            <form onSubmit={handleSend} className="flex flex-col gap-4">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                className="border border-[#d0e8d6] rounded-lg px-4 py-2.5 text-sm outline-none focus:border-[#2a7c3f]"
              />
              <button
                type="submit"
                className="bg-[#2a7c3f] hover:bg-[#1a5c2e] text-white font-semibold py-2.5 rounded-lg transition-colors text-sm"
              >
                Enviar estudo
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export const EstudoPage = () => {
  const [showEmailModal, setShowEmailModal] = useState(false)

  return (
    <div className="min-h-screen bg-white font-sans">
      <Header onSendEmail={() => setShowEmailModal(true)} />
      <HeroSection />
      <BrokerProfile />
      <GDSStats />
      <MarketingPlan />
      <PropertyDetails />
      <Divider />
      <ComparableTable />
      <PriceRecommendation />
      <CTASection onSendEmail={() => setShowEmailModal(true)} />
      <FooterSection />
      {showEmailModal && <EmailModal onClose={() => setShowEmailModal(false)} />}
    </div>
  )
}
