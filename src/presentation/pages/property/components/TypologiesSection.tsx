'use client'

import type { IPropertyTypology } from '@/domain/models'
import { PropertyImage } from '@/presentation/components/PropertyImage'
import { BookingGate } from './BookingGate'
import {
  AreaUtilIcon,
  QuartosIcon,
  VagasIcon,
} from '@/presentation/components/icons/PropertyIcons'
import { ON_REQUEST, hasPriceValue } from '@/presentation/utils/priceLabel'
import { Dismiss20Regular } from '@fluentui/react-icons'
import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * "Plantas e tipologias" — uma planta por card dentro da ficha do produto
 * (pedido Abyara 04/08/2026 — Ygor, modelo Lopes: deixar evidente quais
 * tipologias existem, com a imagem da planta quando houver).
 *
 * As tipologias vêm das linhas da planilha agrupadas por empreendimento (ver
 * `convertAbyaraProperties`). A imagem (`plantaUrl`) é curadoria: a planilha não
 * traz, então enquanto não houver planta o card mostra um marcador honesto —
 * nunca a foto de outro imóvel.
 *
 * O card só é clicável quando existe vínculo confiável com a própria tipologia.
 * Planta genérica do empreendimento nunca abre aqui: isso mostrava imagem errada
 * para a metragem escolhida. Sem vínculo, o card permanece inerte.
 */
interface TypologiesSectionProps {
  typologies?: IPropertyTypology[]
  /** Link do booking/apresentação (PDF da planilha) — costuma ter as plantas. */
  presentationUrl?: string
  /** Nome do empreendimento — vai no lead do Sigavi quando abre o booking. */
  empreendimento: string
}

const Spec = ({
  icon,
  children,
}: { icon: React.ReactNode; children: React.ReactNode }) => (
  <div className="flex items-center gap-1.5">
    {icon}
    <span className="font-manrope text-xs text-[#595959]">{children}</span>
  </div>
)

/** Grade leve de "planta técnica" atrás do marcador de planta ausente. */
const BlueprintGrid = () => (
  <div
    className="absolute inset-0 opacity-60"
    style={{
      backgroundImage:
        'linear-gradient(#e8ecef 1px, transparent 1px), linear-gradient(90deg, #e8ecef 1px, transparent 1px)',
      backgroundSize: '20px 20px',
    }}
  />
)

interface TypologyCardProps {
  typology: IPropertyTypology
  onOpenPlantas: (typology: IPropertyTypology) => void
}

const TypologyCard = ({ typology, onOpenPlantas }: TypologyCardProps) => {
  const priced = hasPriceValue(typology.price)
  const hasPlanta = !!typology.plantaUrl
  const actionLabel = hasPlanta ? 'Ver planta ampliada' : ''

  const handleOpen = () => {
    if (hasPlanta) onOpenPlantas(typology)
  }

  const body = (
    <>
      <div className="relative aspect-[4/3] bg-[#f7f8fa] overflow-hidden">
        {hasPlanta ? (
          <PropertyImage
            src={typology.plantaUrl}
            title={`Planta ${typology.label}`}
            className="object-contain transition-transform duration-200 group-hover:scale-[1.03]"
            sizes="(max-width: 640px) 50vw, 33vw"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <BlueprintGrid />
            <span className="relative rounded-full bg-white/90 px-3 py-1 font-manrope text-[11px] font-medium text-[#808080]">
              Planta em breve
            </span>
          </div>
        )}

        {/* Convite à ação — só quando há algo pra abrir de verdade. */}
        {hasPlanta && (
          <span className="absolute inset-x-0 bottom-0 flex items-center justify-center bg-gradient-to-t from-black/65 to-transparent pt-6 pb-2 font-manrope text-[11px] font-semibold text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
            {actionLabel}
          </span>
        )}
      </div>

      <div className="flex flex-col gap-2 p-4 text-left">
        <h3 className="font-manrope text-sm font-bold text-[#1a1a1a] leading-5">
          {typology.label}
        </h3>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {typology.area > 0 && (
            <Spec icon={<AreaUtilIcon className="w-5 h-5 text-[#1a1a1a]" />}>
              {typology.area} m²
            </Spec>
          )}
          {typology.bedrooms > 0 && (
            <Spec icon={<QuartosIcon className="w-5 h-5 text-[#1a1a1a]" />}>
              {typology.bedrooms}{' '}
              {typology.bedrooms === 1 ? 'quarto' : 'quartos'}
            </Spec>
          )}
          {typology.parking > 0 && (
            <Spec icon={<VagasIcon className="w-5 h-5 text-[#1a1a1a]" />}>
              {typology.parking} {typology.parking === 1 ? 'vaga' : 'vagas'}
            </Spec>
          )}
        </div>

        <div className="flex flex-col">
          <span className="font-manrope text-[11px] font-medium text-[#808080]">
            Venda
          </span>
          <span className="font-manrope text-base font-bold text-[#1a1a1a] leading-6">
            {priced ? typology.price : ON_REQUEST}
          </span>
          {typology.valorM2 && priced && (
            <span className="font-manrope text-[11px] text-[#808080]">
              Valor do m² {typology.valorM2}
            </span>
          )}
        </div>
      </div>
    </>
  )

  const shell =
    'group flex flex-col rounded-2xl border border-[#e8e8e8] overflow-hidden bg-white text-left transition-colors'

  // Sem nada pra abrir → article inerte (sem cursor de clique, sem hover).
  if (!hasPlanta) {
    return <article className={shell}>{body}</article>
  }

  return (
    <button
      type="button"
      onClick={handleOpen}
      aria-label={`${actionLabel} — ${typology.label}, ${typology.area} m²`}
      className={`${shell} cursor-pointer hover:border-[#298ee6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#298ee6]`}
    >
      {body}
    </button>
  )
}

/**
 * Visualizador da planta vinculada. Usa o `<dialog>` nativo com `showModal()`: Esc, foco
 * preso no modal e backdrop vêm do navegador — menos código nosso pra errar.
 * Fecha também no clique fora (o alvo do clique é o próprio dialog).
 */
const PlantaViewer = ({
  typology,
  onClose,
}: {
  typology: IPropertyTypology
  onClose: () => void
}) => {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    ref.current?.showModal()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [])

  const especificacoes = [
    typology.area > 0 ? `${typology.area} m²` : '',
    typology.bedrooms > 0
      ? `${typology.bedrooms} ${typology.bedrooms === 1 ? 'quarto' : 'quartos'}`
      : '',
    typology.parking > 0
      ? `${typology.parking} ${typology.parking === 1 ? 'vaga' : 'vagas'}`
      : '',
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose()
      }}
      aria-label={`Planta ${typology.label}`}
      className="fixed inset-0 z-[100] m-auto max-h-full w-full max-w-5xl bg-transparent p-4 backdrop:bg-black/80"
    >
      <div className="relative z-10 flex max-h-full w-full flex-col gap-3">
        <div className="flex items-center justify-between gap-4">
          <div className="flex flex-col">
            <span className="font-manrope text-base font-bold text-white">
              {typology.label}
            </span>
            <span className="font-manrope text-xs text-white/70">
              {especificacoes}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="flex size-10 flex-shrink-0 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
          >
            <Dismiss20Regular className="size-5" />
          </button>
        </div>

        <div className="relative h-[72vh] w-full overflow-hidden rounded-2xl bg-white p-2">
          <PropertyImage
            src={typology.plantaUrl}
            title={`Planta ${typology.label}`}
            alt={`Planta ${typology.label}`}
            sizes="(max-width: 1024px) 100vw, 960px"
            priority
            className="object-contain"
          />
        </div>
      </div>
    </dialog>
  )
}

export const TypologiesSection = ({
  typologies,
  presentationUrl,
  empreendimento,
}: TypologiesSectionProps) => {
  const [aberta, setAberta] = useState<IPropertyTypology | null>(null)
  const abrir = useCallback((t: IPropertyTypology) => setAberta(t), [])
  const fechar = useCallback(() => setAberta(null), [])

  if (!typologies || typologies.length === 0) return null

  const linkedCount = typologies.filter(
    (typology) => !!typology.plantaUrl,
  ).length

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-manrope text-lg font-bold text-[#1a1a1a]">
          Plantas e tipologias
        </h2>
        <span className="font-manrope text-xs text-[#808080]">
          {typologies.length} opções disponíveis
          {linkedCount > 0 ? ` · ${linkedCount} com planta` : ''}
        </span>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {typologies.map((t) => (
          <TypologyCard
            key={`${t.label}-${t.area}-${t.bedrooms}-${t.price}`}
            typology={t}
            onOpenPlantas={abrir}
          />
        ))}
      </div>

      {presentationUrl && (
        <BookingGate
          url={presentationUrl}
          empreendimento={empreendimento}
          className="self-start font-manrope text-sm font-bold text-[#298ee6] no-underline hover:underline cursor-pointer bg-transparent border-0 p-0"
        >
          Ver apresentação completa do empreendimento
        </BookingGate>
      )}

      <p className="font-manrope text-xs text-[#a0a0a0] italic">
        Tipologias e valores sujeitos a disponibilidade.
        {linkedCount > 0
          ? ' As plantas exibidas estão vinculadas às respectivas tipologias.'
          : ' As plantas deste empreendimento ainda não estão no site — veja a apresentação completa.'}
      </p>

      {aberta?.plantaUrl && <PlantaViewer typology={aberta} onClose={fechar} />}
    </section>
  )
}
