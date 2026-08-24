import { getTenantConfig } from '@/infra/config/tenant'
import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  // Nome, descrição e cor saem do tenant ativo — estavam fixos na Abyara, então
  // o app instalado de qualquer outro tenant se chamava "Abyara".
  const { branding } = getTenantConfig()

  return {
    name: `${branding.name} - Portal de Imóveis`,
    short_name: branding.name,
    description: branding.tagline,
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: branding.primaryColor,
    orientation: 'portrait-primary',
    icons: [
      {
        src: '/icon-192x192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/icon-512x512.png',
        sizes: '512x512',
        type: 'image/png',
      },
      {
        src: '/icon-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
    categories: ['business', 'lifestyle'],
    lang: 'pt-BR',
  }
}
