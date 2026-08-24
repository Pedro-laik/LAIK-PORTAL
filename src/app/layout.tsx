import { getTenantConfig } from '@/infra/config/tenant'
import {
  GtmHeadScript,
  GtmNoScript,
} from '@/presentation/components/analytics/GoogleTagManager'
import {
  OrganizationJsonLd,
  SearchResultsJsonLd,
} from '@/presentation/components/seo/JsonLd'
import { defaultAssistantIdentity } from '@/presentation/config/assistant'
import type { Metadata, Viewport } from 'next'
import { Kodchasan, Krona_One, Manrope } from 'next/font/google'
import { Providers } from './providers'

import '@/presentation/styles/globals.css'

const { branding, siteUrl } = getTenantConfig()
// Nome do assistente do tenant ativo. As descricoes de SEO tinham o nome fixo,
// entao todo tenant anunciava o assistente de outro.
const assistantName = defaultAssistantIdentity().name

// Fontes otimizadas via next/font — elimina render-blocking CSS externo
// font-display: swap automatico, self-hosted, zero CLS
const manrope = Manrope({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-manrope',
  display: 'swap',
  preload: true,
})

const kodchasan = Kodchasan({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-kodchasan',
  display: 'swap',
  preload: false,
})

const kronaOne = Krona_One({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-krona-one',
  display: 'swap',
  preload: false,
})

/**
 * Variáveis CSS da marca, para o Tailwind poder usar a cor do TENANT em valor
 * arbitrário (`text-[var(--marca)]`).
 *
 * Existe porque o navy da Abyara (#1B3A6B) estava escrito à mão em ~20 lugares
 * — a página de contato inteira, um marcador do /sobre. Qualquer outra marca
 * herdava a cor do cliente. Aqui a cor entra uma vez, no elemento raiz.
 */
function variaveisDaMarca(hex: string): Record<string, string> {
  const n = Number.parseInt(hex.replace('#', ''), 16)
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255]
  // Escurece ~18% para o estado :hover dos botões cheios.
  const esc = (v: number) => Math.round(v * 0.82)
  return {
    '--marca': hex,
    '--marca-10': `rgba(${r}, ${g}, ${b}, 0.1)`,
    '--marca-escura': `rgb(${esc(r)}, ${esc(g)}, ${esc(b)})`,
  }
}

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${branding.name} - Imóveis para Comprar e Alugar | Portal Imobiliário`,
    template: `%s | ${branding.name}`,
  },
  description: `Encontre o imóvel ideal para comprar ou alugar em São Paulo e região. Apartamentos, casas e terrenos com busca inteligente, assistente virtual ${assistantName} e atendimento personalizado.`,
  keywords: [
    'imóveis',
    'comprar imóvel',
    'alugar imóvel',
    'apartamento à venda',
    'casa para alugar',
    'imobiliária São Paulo',
    'portal imobiliário',
    'imóveis São Paulo',
    'apartamento São Paulo',
    'casa São Paulo',
    branding.name,
    'busca de imóveis',
    'imóvel novo',
    'lançamento imobiliário',
  ],
  authors: [{ name: branding.legalName }],
  creator: branding.legalName,
  publisher: branding.legalName,
  formatDetection: {
    telephone: true,
    email: true,
    address: true,
  },
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    siteName: branding.name,
    title: `${branding.name} - Imóveis para Comprar e Alugar`,
    description: `Encontre o imóvel ideal para comprar ou alugar com busca inteligente e assistente virtual ${assistantName}.`,
    url: '/',
  },
  twitter: {
    card: 'summary_large_image',
    title: `${branding.name} - Portal Imobiliário`,
    description: `Encontre o imóvel ideal para comprar ou alugar com busca inteligente e assistente virtual ${assistantName}.`,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    // Adicionar quando disponivel:
    // google: 'GOOGLE_SITE_VERIFICATION_CODE',
    // yandex: 'YANDEX_VERIFICATION_CODE',
  },
  category: 'real estate',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#298ee6',
}

const themeScript = `
(() => {
  try {
    const theme = localStorage.getItem('portal-theme') === 'dark' ? 'dark' : 'light';
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.dataset.theme = theme;
  } catch (_) {}
})();
`

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html
      lang="pt-BR"
      suppressHydrationWarning
      className={`${manrope.variable} ${kodchasan.variable} ${kronaOne.variable}`}
      style={variaveisDaMarca(branding.primaryColor) as React.CSSProperties}
    >
      <head>
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: Static theme bootstrap prevents a dark-mode flash before hydration. */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {/* DNS prefetch para dominios externos */}
        <link rel="dns-prefetch" href="//images.unsplash.com" />
        <link
          rel="preconnect"
          href="https://images.unsplash.com"
          crossOrigin="anonymous"
        />
      </head>
      <body className={manrope.className}>
        <GtmNoScript />
        <GtmHeadScript />
        <OrganizationJsonLd />
        <SearchResultsJsonLd />
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
