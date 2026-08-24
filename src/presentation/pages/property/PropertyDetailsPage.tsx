'use client'

import type { IProperty } from '@/domain/models'
import { isAbcLocation } from '@/infra/converters/AbyaraPropertyConverter'
import { fetchPropertyById } from '@/infra/services/api'
import { LyaFloatingBar } from '@/presentation/components'
import { defaultAssistant } from '@/presentation/config/assistant'
import type { ChatSuggestionContext } from '@/presentation/utils/chatSuggestion'
import { ChevronRight12Regular } from '@fluentui/react-icons'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import {
  AgentContactCard,
  MobilePropertyCTA,
  NeighborhoodSection,
  PhotoGallery,
  PropertyActionBar,
  PropertyDescription,
  PropertyFeatures,
  PropertyInfo,
  ScheduleVisitCard,
  ShareMenu,
  TypologiesSection,
} from './components'

/* ── Property type label map ── */
const TYPE_LABELS: Record<string, string> = {
  apartamento: 'Apartamentos',
  casa: 'Casas',
  cobertura: 'Coberturas',
  terreno: 'Terrenos',
  comercial: 'Comerciais',
  rural: 'Rurais',
}

/* ── Exclusivo badge icon ── */
const ExclusivoIcon = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
    <circle cx="8" cy="8" r="8" fill="#D4A843" />
    <path
      d="M4.5 8.5L6.5 10.5L11.5 5.5"
      stroke="white"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

/* ── Back button icon ── */
const BackIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
    <path
      d="M12 5l-5 5 5 5"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

/* ── Share icon (square with arrow) ── */
const ShareIcon = () => (
  <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
    <path
      d="M13.33 12.84l4.5-4.42.05-.07a.59.59 0 00-.05-.77l-4.5-4.42-.06-.05c-.36-.27-.9-.01-.9.47V5.7l-.22.01C8.6 6.01 6.5 8.26 6 12.35c-.06.53.54.85.93.5a9.64 9.64 0 014.45-2.38c.24-.06.5-.1.74-.12l.26-.02v2.17c.06.46.61.67.95.34zm-1.1-6.12l1.15-.08V4.61L16.82 8l-3.44 3.39V9.23l-1.36.12c-1.7.19-3.32.87-4.83 2 .3-1.33.8-2.34 1.47-3.06a5.2 5.2 0 013.57-1.57zM5.5 4A2.5 2.5 0 003 6.5v8A2.5 2.5 0 005.5 17h8a2.5 2.5 0 002.5-2.5v-1a.5.5 0 00-1 0v1c0 .83-.67 1.5-1.5 1.5h-8A1.5 1.5 0 014 14.5v-8C4 5.67 4.67 5 5.5 5h3a.5.5 0 000-1h-3z"
      fill="currentColor"
    />
  </svg>
)

/* ── Loading Skeleton ── */
const LoadingSkeleton = () => (
  <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-8 animate-pulse">
    <div className="h-4 w-96 bg-[#f2f2f2] rounded mb-4" />
    <div className="flex items-center gap-3 mb-3">
      <div className="h-7 w-20 bg-[#f2f2f2] rounded-lg" />
      <div className="h-7 w-24 bg-[#f2f2f2] rounded-lg" />
    </div>
    <div className="h-8 w-[60%] bg-[#f2f2f2] rounded mb-6" />
    <div className="h-[520px] bg-[#f2f2f2] rounded-2xl mb-8" />
    <div className="flex gap-8">
      <div className="flex-1 flex flex-col gap-6">
        <div className="h-8 w-48 bg-[#f2f2f2] rounded" />
        <div className="h-20 w-full bg-[#f2f2f2] rounded-xl" />
        <div className="h-4 w-full bg-[#f2f2f2] rounded" />
      </div>
      <div className="hidden lg:block w-[380px] flex-shrink-0">
        <div className="h-[400px] bg-[#f2f2f2] rounded-2xl" />
      </div>
    </div>
  </div>
)

interface PropertyDetailsPageProps {
  initialProperty?: IProperty | null
}

export const PropertyDetailsPage = ({
  initialProperty,
}: PropertyDetailsPageProps) => {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [property, setProperty] = useState<IProperty | null>(
    initialProperty ?? null,
  )
  const [loading, setLoading] = useState(!initialProperty)
  const [error, setError] = useState<string | null>(null)
  const [shareOpen, setShareOpen] = useState(false)

  useEffect(() => {
    if (!id) return

    if (initialProperty?.id === id) {
      setProperty(initialProperty)
      setError(null)
      setLoading(false)
      return
    }

    const loadProperty = async () => {
      try {
        setLoading(true)
        setError(null)
        const data = await fetchPropertyById(id)
        setProperty(data)
      } catch {
        setError('Imóvel não encontrado.')
      } finally {
        setLoading(false)
      }
    }

    loadProperty()
  }, [id, initialProperty])

  // Jornada do lead: registra o empreendimento visto + captura a campanha (UTM/
  // GTM). Vai anexado ao lead (descrição no CRM/Sigavi). Só client.
  // Também detecta "retorno a um imóvel" (já visto antes) pra sugestão da Gaby/
  // May — precisa checar ANTES de trackEmpreendimento adicionar o título.
  const [isRevisit, setIsRevisit] = useState(false)
  useEffect(() => {
    import('@/infra/tracking/leadJourney')
      .then((m) => {
        m.captureCampaign()
        if (property?.title) {
          setIsRevisit(m.getLeadContext().journey.includes(property.title))
          m.trackEmpreendimento(property.title)
        }
      })
      .catch(() => {})
  }, [property?.title])

  const suggestionContext = useMemo<ChatSuggestionContext>(
    () =>
      property?.title
        ? { type: 'property', title: property.title, revisit: isRevisit }
        : { type: 'default' },
    [property?.title, isRevisit],
  )

  if (loading) return <LoadingSkeleton />

  if (error || !property) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-8 flex flex-col items-center justify-center min-h-[400px] gap-4">
        <p className="font-manrope text-lg text-[#595959]">
          {error ?? 'Imóvel não encontrado.'}
        </p>
        <Link
          href="/busca"
          className="font-manrope text-sm font-medium text-[#298ee6] hover:underline"
        >
          Voltar para busca
        </Link>
      </div>
    )
  }

  const hasExclusivo = property.badges?.includes('Exclusivo')
  const hasLancamento = property.badges?.includes('Lançamento')
  const typeLabel = TYPE_LABELS[property.type] || property.type
  // Assistente do chat = padrão do tenant (Gaby no Abyara/lançamentos, May no
  // Prontos). No mesmo tenant todos os imóveis usam o mesmo assistente.
  const chatAssistant = defaultAssistant()

  /* ── Singular type label for the full title ── */
  const TYPE_SINGULAR: Record<string, string> = {
    apartamento: 'Apartamento',
    casa: 'Casa',
    cobertura: 'Cobertura',
    terreno: 'Terreno',
    comercial: 'Comercial',
    rural: 'Rural',
  }
  const typeSingular = TYPE_SINGULAR[property.type] || property.type

  /* ── Build the full descriptive title ── */
  const purposeLabel = property.purpose?.includes('comprar')
    ? 'à venda'
    : property.purpose?.includes('alugar')
      ? 'para alugar'
      : 'à venda'
  const price = property.purpose?.includes('comprar')
    ? property.salePrice
    : property.rentPrice
  const fullTitle = `${typeSingular} com ${property.bedrooms} quartos, ${property.area} m², ${purposeLabel} por ${price} - ${property.address} - ${property.neighborhood} - ${property.city}/${property.state}`

  return (
    <div className="max-w-[1440px] mx-auto px-4 lg:px-8 pt-0 sm:pt-6 lg:pt-8 pb-40 lg:pb-32">
      {/* ══════════ DESKTOP HEADER (hidden on mobile) ══════════ */}
      <div className="hidden sm:block">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-1.5 mb-2 text-sm font-manrope flex-wrap">
          <Link
            href="/"
            className="text-[#808080] hover:text-[#298ee6] transition-colors"
          >
            Início
          </Link>
          <ChevronRight12Regular className="text-[#d8d8d8] size-3" />
          <Link
            href="/busca"
            className="text-[#808080] hover:text-[#298ee6] transition-colors"
          >
            Imóveis
          </Link>
          <ChevronRight12Regular className="text-[#d8d8d8] size-3" />
          <Link
            href={`/busca?type=${property.type}`}
            className="text-[#808080] hover:text-[#298ee6] transition-colors"
          >
            {typeLabel}
          </Link>
          <ChevronRight12Regular className="text-[#d8d8d8] size-3" />
          <Link
            href={`/busca?city=${encodeURIComponent(property.city)}`}
            className="text-[#808080] hover:text-[#298ee6] transition-colors"
          >
            {property.city}
          </Link>
          <ChevronRight12Regular className="text-[#d8d8d8] size-3" />
          <span className="text-[#1a1a1a] font-medium">{property.code}</span>
        </nav>

        {/* Tags row */}
        <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[#f2f2f2] text-[#595959] text-xs font-semibold font-manrope tracking-wide">
              {property.code}
            </span>
            {hasExclusivo && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#404040] text-white text-xs font-semibold font-manrope">
                <ExclusivoIcon />
                Exclusivo
              </span>
            )}
            {hasLancamento && (
              <span className="inline-flex items-center px-3 py-1 rounded-lg bg-[#298ee6] text-white text-xs font-semibold font-manrope">
                Lançamento
              </span>
            )}
          </div>
        </div>

        {/* Title row */}
        <div className="flex items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => router.back()}
              className="flex items-center justify-center w-10 h-10 rounded-full border border-[#d8d8d8] text-[#1a1a1a] hover:bg-[#f2f2f2] transition-colors flex-shrink-0"
            >
              <BackIcon />
            </button>
            <h1 className="font-manrope text-xl sm:text-2xl lg:text-[28px] font-bold text-[#1a1a1a] leading-tight line-clamp-2">
              {property.title}
              <span className="text-[#808080] font-normal text-lg sm:text-xl lg:text-2xl ml-2">
                — {property.neighborhood}, {property.city}
              </span>
            </h1>
          </div>
          <button
            type="button"
            aria-label="Compartilhar"
            onClick={() => setShareOpen(true)}
            className="flex items-center justify-center w-10 h-10 rounded-full border border-[#d8d8d8] text-[#1a1a1a] hover:bg-[#f2f2f2] transition-colors flex-shrink-0"
          >
            <ShareIcon />
          </button>
        </div>
      </div>

      {/* ══════════ PHOTO GALLERY — full-bleed on mobile ══════════ */}
      <div className="-mx-4 sm:mx-0 relative">
        {/* Mobile: back + share buttons overlaid on image */}
        <div className="sm:hidden absolute inset-x-4 top-4 z-20 flex items-center justify-between pointer-events-none">
          <button
            type="button"
            onClick={() => router.back()}
            className="pointer-events-auto flex items-center justify-center w-10 h-10 rounded-full bg-white/90 backdrop-blur-sm text-[#1a1a1a] shadow-md"
          >
            <BackIcon />
          </button>
          <button
            type="button"
            aria-label="Compartilhar"
            onClick={() => setShareOpen(true)}
            className="pointer-events-auto flex items-center justify-center w-10 h-10 rounded-full bg-white/90 backdrop-blur-sm text-[#1a1a1a] shadow-md"
          >
            <ShareIcon />
          </button>
        </div>

        <PhotoGallery
          images={property.images}
          title={property.title}
          address={property.address}
          neighborhood={property.neighborhood}
          city={property.city}
          state={property.state}
          latitude={property.latitude}
          longitude={property.longitude}
          presentationUrl={property.presentationUrl}
        />

        {/* Destaque do banner (por empreendimento, editado no painel):
            preço + frase curta sobre a foto. Só aparece quando cadastrado. */}
        {(property.destaquePreco || property.destaqueTexto) && (
          <div className="absolute left-4 bottom-4 z-20 pointer-events-none max-w-[85%] sm:max-w-[420px]">
            <div className="rounded-2xl bg-white/95 backdrop-blur-sm shadow-lg px-4 py-3 border border-white/60">
              {property.destaquePreco && (
                <p className="font-manrope text-lg sm:text-xl font-extrabold text-[#1a1a1a] leading-tight">
                  {property.destaquePreco}
                </p>
              )}
              {property.destaqueTexto && (
                <p className="font-manrope text-xs sm:text-sm text-[#595959] leading-snug mt-0.5">
                  {property.destaqueTexto}
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ══════════ MOBILE: tags + title below gallery ══════════ */}
      <div className="sm:hidden mt-4 mb-1">
        {/* Badges row */}
        <div className="flex items-center gap-2 flex-wrap mb-4">
          {hasExclusivo && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#404040] text-white text-xs font-semibold font-manrope">
              <ExclusivoIcon />
              Exclusivo
            </span>
          )}
          {hasLancamento && (
            <span className="inline-flex items-center px-3 py-1.5 rounded-full border border-[#d8d8d8] text-[#1a1a1a] text-xs font-semibold font-manrope">
              Lançamento
            </span>
          )}
        </div>
        {/* Full descriptive title */}
        <h1 className="font-manrope text-[15px] font-bold text-[#1a1a1a] leading-[1.4]">
          {fullTitle}
        </h1>
      </div>

      {/* ═══ Main content + sidebar ═══ */}
      <div className="flex flex-col lg:flex-row gap-8 mt-4 sm:mt-8">
        {/* Left column — main content */}
        <div className="flex-1 flex flex-col gap-5 min-w-0">
          {/* Property Info (prices, specs, address) */}
          <PropertyInfo property={property} />

          {/* Divider */}
          <hr className="border-[#f2f2f2]" />

          {/* Plantas e tipologias — aparece mesmo quando há uma única opção. */}
          {(property.typologies?.length ?? 0) > 0 && (
            <>
              <TypologiesSection
                typologies={property.typologies}
                presentationUrl={property.presentationUrl}
                empreendimento={property.title}
              />
              <hr className="border-[#f2f2f2]" />
            </>
          )}

          {/* Description */}
          <PropertyDescription description={property.description} />

          {/* Vídeo do imóvel (só quando o painel subiu um). `preload="metadata"`
              de propósito: carrega só o cabeçalho, não o arquivo inteiro — o
              vídeo pode ter até 200MB e a maioria dos visitantes não dá play. */}
          {property.video && (
            <>
              <hr className="border-[#f2f2f2]" />
              <section className="flex flex-col gap-4">
                <h2 className="font-manrope text-2xl font-bold text-[#1a1a1a]">
                  Vídeo do imóvel
                </h2>
                {/* biome-ignore lint/a11y/useMediaCaption: vídeo do anúncio, sem faixa de legenda */}
                <video
                  src={property.video}
                  controls
                  preload="metadata"
                  playsInline
                  poster={property.image || undefined}
                  className="w-full rounded-2xl bg-black max-h-[520px]"
                />
              </section>
            </>
          )}

          {/* Divider */}
          <hr className="border-[#f2f2f2]" />

          {/* Features */}
          <PropertyFeatures
            amenities={property.amenities}
            unitFeatures={property.unitFeatures}
            propertyType={property.type}
          />

          {/* Divider */}
          <hr className="border-[#f2f2f2]" />

          {/* Neighborhood */}
          <NeighborhoodSection
            neighborhood={property.neighborhood}
            city={property.city}
          />
        </div>

        {/* Right column — sidebar (desktop only; mobile uses MobilePropertyCTA bottom sheets) */}
        <div className="hidden lg:block w-full lg:w-[380px] flex-shrink-0">
          <div className="lg:sticky lg:top-24 flex flex-col gap-6">
            <ScheduleVisitCard propertyCode={property.code} />
            <AgentContactCard product={property.title} isAbc={isAbcLocation(property)} />
          </div>
        </div>
      </div>

      {/* "Inspirado em vistos recentemente"/similares removido no MVP (eram MOCK) */}

      {/* Lya floating bar — desktop only (mobile has Lya inside MobilePropertyCTA) */}
      <div className="hidden lg:block">
        <LyaFloatingBar assistant={chatAssistant} suggestionContext={suggestionContext} />
      </div>
      <PropertyActionBar property={property} />

      {/* Mobile fixed CTA bar + Lya bar + bottom sheets */}
      <MobilePropertyCTA
        property={property}
        propertyCode={property.code}
        assistant={chatAssistant}
        suggestionContext={suggestionContext}
      />

      {/* Menu de compartilhamento (layout do site, não o share nativo do SO) */}
      <ShareMenu
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        property={property}
      />
    </div>
  )
}
