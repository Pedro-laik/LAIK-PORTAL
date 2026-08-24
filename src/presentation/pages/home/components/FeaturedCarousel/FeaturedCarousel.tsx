'use client'

import { fetchProperties, fetchPropertyById } from '@/infra/services/api'
import { PropertyImage } from '@/presentation/components/PropertyImage'
import {
  ChevronLeft24Regular,
  ChevronRight24Regular,
} from '@fluentui/react-icons'
import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'

// Carrossel de empreendimentos reais da Abyara (mesma fonte do /busca, foto real).
// Ocupa o lugar da antiga grade de categorias na home. Slide grande + setas + dots.
const COUNT = 6
const INTERVAL_MS = 5500

// Fallback: se o painel ainda não definiu destaques (/api/featured vazio), usa
// esta lista curada. Assim que o painel salvar, a config do banco vence.
const FALLBACK_SLUGS = [
  'pintassilgo-336',
  'nik-frei-caneca',
  'arvo',
  'boulevard-praca-da-arvore',
]

interface Slide {
  id: string
  title: string
  location: string
  image: string
  /** Legenda editável no painel (aparece embaixo do título). */
  caption?: string
}

export const FeaturedCarousel = () => {
  const [slides, setSlides] = useState<Slide[]>([])
  const [current, setCurrent] = useState(0)

  useEffect(() => {
    let alive = true

    const load = async () => {
      // 1) Destaques definidos no painel (slug + legenda + foto escolhida).
      const feat = await fetch('/api/featured')
        .then((r) => (r.ok ? r.json() : { items: [] }))
        .catch(() => ({ items: [] }))
      const configured: { slug: string; caption: string; image?: string }[] =
        Array.isArray(feat?.items) ? feat.items : []

      // Resolve cada destaque DIRETO por id (funciona mesmo fora da 1ª página do
      // catálogo e p/ empreendimento só-site). Mantém a ordem e a legenda do painel.
      if (configured.length > 0) {
        const resolved = await Promise.all(
          configured.map(async (i) => {
            try {
              const p = await fetchPropertyById(i.slug)
              // A foto escolhida no painel manda; sem ela, a capa do imóvel.
              // Um empreendimento sem nenhuma das duas não vira slide.
              // A escolhida só vale se AINDA existir nas fotos do imóvel: no
              // Prontos o catálogo é resincronizado da Kenlo, e uma foto que
              // saiu de lá quebraria o slide — nesse caso cai na capa.
              const chosen =
                i.image && (!p?.images?.length || p.images.includes(i.image))
                  ? i.image
                  : undefined
              const image = chosen || p?.image
              if (!p || !image) return null
              return {
                id: p.id,
                title: p.title,
                location: p.location,
                image,
                caption: i.caption || undefined,
              } as Slide
            } catch {
              return null
            }
          }),
        )
        const picked = resolved.filter((s): s is Slide => s !== null)
        if (alive && picked.length > 0) {
          setSlides(picked)
          return
        }
        // Nenhum destaque resolveu com foto → cai no fallback abaixo.
      }

      // 2) Fallback: catálogo (lista curada FALLBACK_SLUGS; senão os primeiros).
      const r = await fetchProperties({
        perPage: 60,
        sortBy: 'relevance',
      }).catch(() => null)
      if (!alive || !r) return
      const withImg = r.properties.filter((p) => p.image)
      const byId = new Map(withImg.map((p) => [p.id, p]))
      const toSlide = (p: (typeof withImg)[number]): Slide => ({
        id: p.id,
        title: p.title,
        location: p.location,
        image: p.image,
      })
      const curated = FALLBACK_SLUGS.flatMap((slug) => {
        const p = byId.get(slug)
        return p ? [toSlide(p)] : []
      })
      const real =
        curated.length > 0 ? curated : withImg.slice(0, COUNT).map(toSlide)
      if (real.length > 0) setSlides(real)
    }

    load()
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    if (slides.length <= 1) return
    const t = setInterval(
      () => setCurrent((c) => (c + 1) % slides.length),
      INTERVAL_MS,
    )
    return () => clearInterval(t)
  }, [slides.length])

  const go = useCallback(
    (dir: 1 | -1) => {
      setCurrent((c) =>
        slides.length ? (c + dir + slides.length) % slides.length : 0,
      )
    },
    [slides.length],
  )

  // Pré-carrega as fotos no cache do navegador (sem montar no DOM), pra trocar
  // de slide sem flash cinza. Só o slide atual é renderizado (abaixo).
  //
  // Aquece a URL DO OTIMIZADOR, não o original do R2: os arquivos do
  // incorporador chegam a 28MB, e pré-carregar 6 deles crus torrava ~100MB de
  // banda do visitante à toa. Aqui pedimos a mesma versão redimensionada que o
  // next/image vai usar, então o preload realmente reaproveita o cache.
  useEffect(() => {
    for (const s of slides) {
      const img = new window.Image()
      img.src = `/_next/image?url=${encodeURIComponent(s.image)}&w=1920&q=75`
    }
  }, [slides])

  // Sem imóveis com foto (ex.: busca falhou) → não renderiza a seção.
  if (slides.length === 0) return null

  const active = slides[current] ?? slides[0]

  return (
    <section className="py-10 px-4 sm:px-6 lg:px-8 w-full max-w-[2000px] mx-auto">
      <h2 className="text-center font-bold text-2xl leading-8 tracking-[-0.8px] text-[#1a1a1a] font-manrope mb-6">
        Empreendimentos em destaque
      </h2>

      {/* Fade a cada troca de slide (o `key` no Link remonta e reanima). */}
      <style>{'@keyframes fc-fade{from{opacity:0}to{opacity:1}}'}</style>

      <div className="relative">
        {/* Renderiza SÓ o slide atual — igual à galeria do detalhe (que funciona):
            <img> simples direto do R2, sem empilhar com opacity. Empilhar todos os
            slides com opacity:0 fazia as fotos não pintarem no navegador real. As
            outras fotos ficam pré-carregadas no cache (useEffect acima), então a
            troca é instantânea. Altura FIXA p/ preencher a largura sem esticar. */}
        <div className="relative h-[420px] sm:h-[520px] lg:h-[600px] rounded-3xl overflow-hidden bg-[#f2f2f2]">
          <Link
            key={active.id}
            href={`/imovel/${active.id}`}
            prefetch={false}
            className="absolute inset-0 block animate-[fc-fade_450ms_ease-out]"
          >
            {/* next/image (via PropertyImage), NÃO <img> cru: as fotos do R2 são
                os originais do incorporador — medimos 5653x8000 e 28MB em
                destaques reais. Com <img> o navegador baixava os 28MB inteiros e
                reduzia sozinho com filtro rápido, o que deixava o slide macio/
                serrilhado (reclamação da Abyara em 07/08/2026: "todas as imagens
                em destaque estão sem qualidade"). O next/image redimensiona no
                servidor com filtro bom, entrega avif/webp e cacheia.
                `sizes` = largura real do slide: quase full-bleed no mobile,
                até 1440px no desktop. */}
            <PropertyImage
              src={active.image}
              title={active.title}
              sizes="(max-width: 640px) 100vw, (max-width: 1440px) 92vw, 1440px"
              priority
              draggable={false}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
            <div className="absolute bottom-0 left-0 p-6 sm:p-8 max-w-[85%]">
              <p className="font-manrope text-sm text-white/80 mb-1">
                {active.location}
              </p>
              <h3 className="font-manrope font-bold text-white text-xl sm:text-3xl tracking-[-0.5px] mb-2 line-clamp-2">
                {active.title}
              </h3>
              {active.caption && (
                <p className="font-manrope text-xl sm:text-3xl font-bold leading-tight tracking-[-0.5px] text-white mb-4 max-w-[48ch] line-clamp-3 [text-shadow:0_1px_10px_rgba(0,0,0,0.35)]">
                  {active.caption}
                </p>
              )}
              <span className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold font-manrope text-[#1a1a1a] mt-2">
                Ver imóvel
              </span>
            </div>
          </Link>
        </div>

        {/* Setas (aqui não há dropdown por perto, então são seguras) */}
        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Empreendimento anterior"
              className="absolute left-4 top-1/2 -translate-y-1/2 z-10 flex size-11 items-center justify-center rounded-full bg-white/95 text-[#1a1a1a] shadow-md hover:bg-white transition-colors"
            >
              <ChevronLeft24Regular className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Próximo empreendimento"
              className="absolute right-4 top-1/2 -translate-y-1/2 z-10 flex size-11 items-center justify-center rounded-full bg-[#298ee6] text-white shadow-md hover:bg-[#2180d0] transition-colors"
            >
              <ChevronRight24Regular className="w-5 h-5" />
            </button>
          </>
        )}
      </div>

      {/* Dots */}
      {slides.length > 1 && (
        <div className="mt-4 flex justify-center gap-2">
          {slides.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setCurrent(i)}
              aria-label={`Ver slide ${i + 1}`}
              className={`h-2 rounded-full transition-all ${
                i === current
                  ? 'w-6 bg-[#298ee6]'
                  : 'w-2 bg-[#d8d8d8] hover:bg-[#b0b0b0]'
              }`}
            />
          ))}
        </div>
      )}
    </section>
  )
}
