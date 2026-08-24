import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Build standalone (server.js + deps mínimas) — imagem Docker enxuta p/ Cloud Run
  output: 'standalone',

  // Image optimization
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'upload.wikimedia.org',
      },
      {
        protocol: 'https',
        hostname: 'pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev',
      },
    ],
    // Formatos modernos para melhor compressao e LCP
    formats: ['image/avif', 'image/webp'],
    // Tamanhos responsivos otimizados
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256],
    // Minimizar payload de imagens
    minimumCacheTTL: 60 * 60 * 24 * 30, // 30 dias
  },

  // Compressao habilitada
  compress: true,

  // Headers de seguranca e performance
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          // Seguranca
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-XSS-Protection', value: '1; mode=block' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(self)',
          },
        ],
      },
      {
        // Cache longo para assets estaticos (JS, CSS, imagens)
        source: '/_next/static/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        // Cache moderado para imagens otimizadas
        source: '/_next/image(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=2592000, stale-while-revalidate=86400',
          },
        ],
      },
      {
        // Paginas HTML — revalidar mas permitir stale
        source: '/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value:
              'public, max-age=0, s-maxage=300, stale-while-revalidate=600',
          },
        ],
      },
    ]
  },

  // Redirects para URLs canonicas
  async redirects() {
    return [
      // Redirecionar trailing slash para sem trailing slash
      {
        source: '/:path+/',
        destination: '/:path+',
        permanent: true,
      },
      // Links legados da Kenlo (site antigo abyaraprontos.com.br):
      // /imovel/detalhes/CO0014-ABYA -> /imovel/CO0014 (o catalogo usa a
      // referencia sem o sufixo "-ABYA" que a Kenlo acrescenta)
      {
        source: '/imovel/detalhes/:ref([A-Za-z]+\\d+)-:sufixo([A-Za-z0-9]+)',
        destination: '/imovel/:ref',
        permanent: true,
      },
      {
        source: '/imovel/detalhes/:ref',
        destination: '/imovel/:ref',
        permanent: true,
      },
      // ── Rotas do SITE ANTIGO da Abyara ────────────────────────────────────
      // O site antigo foi desligado e o dominio passou a servir este portal,
      // mas o Google tem essas URLs indexadas e o visitante caia em 404
      // (medido em 17-18/ago). Aqui vao as de destino OBVIO; o
      // /produto/... e resolvido em src/app/produto/[...slug] porque depende
      // de consultar o catalogo.
      { source: '/nossas-lojas', destination: '/lojas', permanent: true },
      // :path* casa tambem com /institucional sem sufixo (30 acessos em 6h).
      { source: '/institucional/:path*', destination: '/sobre', permanent: true },
      { source: '/institucional', destination: '/sobre', permanent: true },
      // Vaga de corretor: nao existe pagina propria ainda, cai no canal de contato.
      { source: '/trabalhe-conosco', destination: '/contato', permanent: true },
      // O antigo tinha pagina de erro propria e virou destino indexado.
      { source: '/erro/:path*', destination: '/', permanent: true },
    ]
  },

  // Otimizacoes experimentais
  experimental: {
    // Otimizar imports de pacotes
    optimizePackageImports: ['@fluentui/react-icons'],
  },
}

export default nextConfig
