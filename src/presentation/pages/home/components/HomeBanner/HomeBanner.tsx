'use client'

import { useEffect, useState } from 'react'

/**
 * Banner da home, logo abaixo dos destaques (pedido Abyara 05/08/2026 — Ygor:
 * "incluir um banner pela página de destaque").
 *
 * A arte é cadastrada no painel administrativo (aba "Destaques da home") e sai
 * de /api/banner. Sem banner cadastrado — ou com o interruptor desligado — este
 * componente NÃO RENDERIZA NADA: não há moldura vazia, nem "banner em breve",
 * nem espaço reservado empurrando a página.
 */
interface Banner {
  imagem: string
  imagemMobile?: string
  link: string
  alt: string
}

export const HomeBanner = () => {
  const [banner, setBanner] = useState<Banner | null>(null)

  useEffect(() => {
    let vivo = true
    fetch('/api/banner')
      .then((r) => (r.ok ? r.json() : { banner: null }))
      .then((d) => {
        if (vivo) setBanner(d.banner ?? null)
      })
      // Banner é enfeite: se a chamada falhar, a home segue sem ele.
      .catch(() => {})
    return () => {
      vivo = false
    }
  }, [])

  if (!banner) return null

  const arte = (
    <picture>
      {banner.imagemMobile && (
        <source media="(max-width: 640px)" srcSet={banner.imagemMobile} />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={banner.imagem}
        alt={banner.alt}
        className="w-full rounded-2xl object-cover"
      />
    </picture>
  )

  return (
    <section className="w-full px-4 sm:px-6 lg:px-12 py-6 sm:py-8">
      <div className="mx-auto max-w-[1400px]">
        {banner.link ? (
          <a
            href={banner.link}
            target={banner.link.startsWith('http') ? '_blank' : undefined}
            rel={
              banner.link.startsWith('http') ? 'noopener noreferrer' : undefined
            }
            className="block transition-opacity hover:opacity-95"
          >
            {arte}
          </a>
        ) : (
          arte
        )}
      </div>
    </section>
  )
}
