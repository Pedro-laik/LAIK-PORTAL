'use client'

import { useCallback, useEffect, useState } from 'react'

import { siteSections } from '@/infra/config/siteSections'

/**
 * Depoimentos da home (pedido Abyara 05/08/2026 — Ygor: "incluir área de
 * depoimentos").
 *
 * ATÉ 05/08 esta seção tinha 4 depoimentos INVENTADOS chumbados no código —
 * nomes e imobiliárias fictícios, avatar gerado por api.dicebear.com — e por
 * isso estava desligada em `siteSections.depoimentos.enabled`. Reabrir com
 * aquele texto seria publicar depoimento fabricado num site institucional de
 * imobiliária.
 *
 * Agora o conteúdo vem do painel (/api/depoimentos). Sem nada cadastrado, a
 * seção não aparece — nem com moldura, nem com "em breve". O que a Abyara
 * escrever é o que o visitante lê.
 */
interface Depoimento {
  nome: string
  texto: string
  contexto?: string
  foto?: string
}

/** Sem foto, mostra a inicial — evita silhueta genérica de banco de imagem. */
const Avatar = ({ d, size }: { d: Depoimento; size: string }) => (
  <div
    className={`${size} rounded-full overflow-hidden border-4 border-white shadow-md bg-[#eef4fb] flex items-center justify-center flex-shrink-0`}
  >
    {d.foto ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={d.foto}
        alt={d.nome}
        className="w-full h-full object-cover"
      />
    ) : (
      <span className="font-manrope text-2xl font-bold text-[#298ee6]">
        {d.nome.charAt(0).toUpperCase()}
      </span>
    )}
  </div>
)

export const Testimonials = () => {
  const { depoimentos } = siteSections
  const [itens, setItens] = useState<Depoimento[]>([])
  const [activeIndex, setActiveIndex] = useState(0)

  useEffect(() => {
    let vivo = true
    fetch('/api/depoimentos')
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((d) => {
        if (vivo) setItens(d.items ?? [])
      })
      // Falhou? A home segue sem a seção — depoimento não é essencial.
      .catch(() => {})
    return () => {
      vivo = false
    }
  }, [])

  const total = itens.length
  const goNext = useCallback(
    () => setActiveIndex((p) => (total ? (p + 1) % total : 0)),
    [total],
  )
  const goPrev = useCallback(
    () => setActiveIndex((p) => (total ? (p - 1 + total) % total : 0)),
    [total],
  )

  // Nada cadastrado (ou seção desligada) → não renderiza.
  if (!depoimentos.enabled || total === 0) return null

  const current = itens[Math.min(activeIndex, total - 1)]

  return (
    <section className="py-10 bg-[#f5f5f5]">
      <div className="max-w-[1440px] mx-auto px-4 lg:px-8">
        <h2 className="text-center font-bold text-2xl leading-8 tracking-[-0.8px] text-[#1a1a1a] font-manrope mb-8">
          {depoimentos.title}
        </h2>

        {/* Celular: rola pro lado, igual ao carrossel de imóveis.
            Antes era "um card por vez" com setas — o Ygor pediu pra tirar as
            setas (09/08/2026: "não precisa dessa seta no mobile, só rolar pro
            lado como acontece nos imóveis"). As setas ainda estavam posicionadas
            PRA FORA do container (-translate-x-2 / translate-x-2), o que também
            empurrava a largura da página e ajudava no "sambado". */}
        <div
          className="md:hidden -mx-4 px-4 flex gap-4 overflow-x-auto snap-x snap-mandatory [&::-webkit-scrollbar]:hidden"
          style={{ scrollbarWidth: 'none', overscrollBehaviorX: 'contain' }}
        >
          {itens.map((d) => (
            <div
              key={`m-${d.nome}-${d.texto.slice(0, 20)}`}
              className="relative w-[85vw] max-w-sm flex-shrink-0 snap-start"
            >
              <div className="absolute -top-2 left-4 text-[#d8d8d8] text-[80px] leading-none font-serif select-none pointer-events-none z-0">
                &ldquo;
              </div>

              <div className="bg-white rounded-2xl p-6 pt-10 flex flex-col items-center text-center relative z-10 shadow-sm h-full">
                <div className="mb-5">
                  <Avatar d={d} size="w-28 h-28" />
                </div>
                <p className="text-[#595959] text-sm leading-relaxed mb-4 px-2">
                  {d.texto}
                </p>
                <p className="text-[#1a1a1a] text-base font-bold font-manrope">
                  {d.nome}
                </p>
                {d.contexto && (
                  <p className="text-[#808080] text-xs mt-0.5">{d.contexto}</p>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Desktop: grade que se ajusta à quantidade cadastrada — com 2
            depoimentos, 4 colunas deixariam dois buracos. */}
        <div
          className={`hidden md:grid gap-6 ${
            total === 1
              ? 'md:grid-cols-1 md:max-w-md md:mx-auto'
              : total === 2
                ? 'md:grid-cols-2 md:max-w-3xl md:mx-auto'
                : total === 3
                  ? 'md:grid-cols-3'
                  : 'md:grid-cols-4'
          }`}
        >
          {itens.map((d) => (
            <div
              key={`${d.nome}-${d.texto.slice(0, 20)}`}
              className="flex flex-col items-center text-center bg-white rounded-2xl p-6 shadow-sm"
            >
              <div className="mb-3">
                <Avatar d={d} size="w-24 h-24" />
              </div>
              {/* `flex-1` faz o texto ocupar a sobra do card, então o nome
                  encosta na base e fica na MESMA ALTURA em todos os cards —
                  antes ele subia junto com o depoimento mais curto e a linha
                  ficava desalinhada entre um card e outro.
                  Sem `line-clamp`: cortava em 4 linhas e comia o fim da frase
                  (o depoimento do Guilherme terminava em "e em se adaptar ..."),
                  justamente a conclusão de quem falou. O tamanho é controlado no
                  pedido de conteúdo (200 a 400 caracteres), não na marra aqui. */}
              <p className="flex-1 text-[#595959] text-xs leading-relaxed mb-2">
                {d.texto}
              </p>
              <p className="text-[#1a1a1a] text-sm font-semibold">{d.nome}</p>
              {d.contexto && (
                <p className="text-[#808080] text-xs">{d.contexto}</p>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
