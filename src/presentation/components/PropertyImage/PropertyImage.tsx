'use client'

import Image from 'next/image'
import { useState } from 'react'

interface PropertyImagePlaceholderProps {
  title?: string
  className?: string
}

/**
 * Imóvel sem foto: ilustração genérica a 20% de opacidade sobre fundo neutro.
 *
 * Pedido Abyara 05/08/2026 (Ygor): "incluir imagem genérica com 20% de opacidade
 * para imóveis sem imagem". A arte é uma ilustração arquitetônica gerada por IA
 * (`scripts/gerar-imagem-generica.mjs` → `public/imovel-sem-foto.webp`).
 *
 * POR QUE ILUSTRAÇÃO E NÃO FOTO: o site já usou um pool de fotos genéricas e
 * acabou mostrando a fachada de OUTRO empreendimento real no card de quem não
 * tinha foto — ver o comentário em AbyaraPropertyGateway. Um desenho abstrato não
 * é o prédio de ninguém, então não induz ninguém a erro.
 *
 * A opacidade fica na IMAGEM, não no container: aplicar no container desbotaria
 * também o rótulo, e ele precisa continuar legível — a pessoa tem que entender
 * que a foto está por vir, não que o card quebrou.
 */
export const PropertyImagePlaceholder = ({
  title,
  className = '',
}: PropertyImagePlaceholderProps) => {
  return (
    <div
      className={`relative flex h-full w-full items-center justify-center overflow-hidden bg-[#f2f4f7] ${className}`}
      aria-label={title ? `Foto em breve: ${title}` : 'Foto em breve'}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/imovel-sem-foto.webp"
        alt=""
        aria-hidden="true"
        draggable={false}
        className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover opacity-20"
      />
      <span className="absolute inset-x-0 bottom-3 text-center font-manrope text-[11px] font-medium uppercase tracking-[0.14em] text-[#8a8f98]">
        Foto em breve
      </span>
    </div>
  )
}

interface PropertyImageProps {
  src?: string
  title: string
  alt?: string
  className?: string
  /** Hint de tamanho p/ o resize do next/image. Default = card de listagem. */
  sizes?: string
  /** True só p/ imagens above-the-fold (LCP). */
  priority?: boolean
  draggable?: boolean
}

// Tamanho típico de um card de listagem (1/4 no desktop, 1/2 no mobile).
const DEFAULT_SIZES = '(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw'

/**
 * Foto de imóvel via `next/image` (resize p/ o tamanho exibido + avif/webp +
 * cache) — corta o peso das fotos full-res do R2 (~400KB → ~40KB no card). Usa
 * `fill`: TODO caller precisa de um container `position: relative` (já é o caso
 * em todos os cards). Sem `src` — ou se a otimização/carregamento falhar
 * (ex: otimizador 500/504 sob carga) — mostra o placeholder de marca em vez de
 * uma imagem quebrada.
 */
export const PropertyImage = ({
  src,
  title,
  alt,
  className = '',
  sizes = DEFAULT_SIZES,
  priority = false,
  draggable,
}: PropertyImageProps) => {
  const [failed, setFailed] = useState(false)

  if (!src || failed) {
    return <PropertyImagePlaceholder title={title} className={className} />
  }

  return (
    <Image
      src={src}
      alt={alt || title}
      fill
      sizes={sizes}
      priority={priority}
      loading={priority ? undefined : 'lazy'}
      draggable={draggable}
      onError={() => setFailed(true)}
      className={`object-cover object-center ${className}`}
    />
  )
}
