'use client'

import type { IProperty } from '@/domain/models'
import { getTenantConfig } from '@/infra/config/tenant'
import { type IAgency, MOCK_AGENCIES, MOCK_PROPERTIES } from '@/infra/mocks'
import { PropertyHoverActions } from '@/presentation/components/PropertyHoverActions'
import {
  AreaIcon,
  BathroomIcon,
  BedroomIcon,
  ParkingIcon,
} from '@/presentation/components/icons/PropertyIcons'
import { MainLayout } from '@/presentation/layouts/MainLayout'
import {
  RENT_LABEL,
  SALE_LABEL,
  hasRent,
  rentPriceValue,
  salePriceValue,
} from '@/presentation/utils/priceLabel'
import { ChevronRight12Regular } from '@fluentui/react-icons'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'

/* ── Icons ── */
const PhoneIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
    <path
      d="M17.924 14.382a1.5 1.5 0 01-.212 1.894l-1.286 1.286a2.5 2.5 0 01-2.671.582 18.834 18.834 0 01-6.31-4.09 18.833 18.833 0 01-4.089-6.31 2.5 2.5 0 01.582-2.671l1.286-1.286a1.5 1.5 0 011.894-.212l2.018 1.211a1.5 1.5 0 01.614 1.74l-.505 1.515a.5.5 0 00.12.506l2.775 2.775a.5.5 0 00.506.12l1.515-.505a1.5 1.5 0 011.74.614l1.211 2.018z"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  </svg>
)

const EmailIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
    <rect
      x="2"
      y="4"
      width="16"
      height="12"
      rx="2"
      stroke="currentColor"
      strokeWidth="1.5"
      fill="none"
    />
    <path
      d="M2 6l8 5 8-5"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

const LocationIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
    <path
      d="M10 2C6.686 2 4 4.686 4 8c0 4.418 6 10 6 10s6-5.582 6-10c0-3.314-2.686-6-6-6z"
      stroke="currentColor"
      strokeWidth="1.5"
      fill="none"
    />
    <circle
      cx="10"
      cy="8"
      r="2"
      stroke="currentColor"
      strokeWidth="1.5"
      fill="none"
    />
  </svg>
)

const WhatsAppIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" />
    <path d="M12 2C6.477 2 2 6.477 2 12c0 1.89.525 3.66 1.438 5.168L2 22l4.832-1.438A9.955 9.955 0 0012 22c5.523 0 10-4.477 10-10S17.523 2 12 2zm0 18a8 8 0 01-4.243-1.217l-.293-.18-3.072.912.912-3.072-.18-.293A8 8 0 1112 20z" />
  </svg>
)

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

/* ── Property card (reused pattern) ── */
const PropertyCard = ({ property }: { property: IProperty }) => (
  <Link
    href={`/imovel/${property.id}`}
    className="flex flex-col group cursor-pointer"
  >
    <div className="aspect-[4/3] relative rounded-2xl overflow-hidden mb-3">
      <img
        src={property.image}
        alt={property.title}
        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
      />
      {property.badges && property.badges.length > 0 && (
        <div className="absolute top-3 left-3 flex gap-1.5 z-10">
          {property.badges.map((badge) => (
            <span
              key={badge}
              className={`px-2 py-0.5 rounded-md text-xs font-medium ${
                badge === 'Exclusivo'
                  ? 'bg-[#404040] text-white'
                  : 'bg-[#f2f2f2] text-[#1a1a1a]'
              }`}
            >
              {badge}
            </span>
          ))}
        </div>
      )}
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-all duration-200 translate-y-2 group-hover:translate-y-0 z-10">
        <PropertyHoverActions property={property} />
      </div>
    </div>
    <p className="font-manrope font-bold text-sm text-[#1a1a1a] truncate mb-0.5">
      {property.title}
    </p>
    <p className="font-manrope text-xs text-[#808080] truncate mb-2">
      {property.location}
    </p>
    <div className="flex items-center gap-4 mb-2">
      <div className="flex items-center gap-1.5">
        <AreaIcon className="size-3.5 text-[#595959]" />
        <span className="font-manrope text-xs text-[#595959]">
          {property.area} m2
        </span>
      </div>
      {property.bedrooms > 0 && (
        <div className="flex items-center gap-1.5">
          <BedroomIcon className="size-3.5 text-[#595959]" />
          <span className="font-manrope text-xs text-[#595959]">
            {property.bedrooms}
          </span>
        </div>
      )}
      {property.bathrooms > 0 && (
        <div className="flex items-center gap-1.5">
          <BathroomIcon className="size-3.5 text-[#595959]" />
          <span className="font-manrope text-xs text-[#595959]">
            {property.bathrooms}
          </span>
        </div>
      )}
      {property.parking > 0 && (
        <div className="flex items-center gap-1.5">
          <ParkingIcon className="size-3.5 text-[#595959]" />
          <span className="font-manrope text-xs text-[#595959]">
            {property.parking}
          </span>
        </div>
      )}
    </div>
    <div className="flex items-baseline gap-3">
      <div className="flex flex-col">
        <span className="font-manrope text-[10px] text-[#808080]">
          {SALE_LABEL}
        </span>
        <span className="font-manrope font-bold text-sm text-[#1a1a1a]">
          {salePriceValue(property)}
        </span>
      </div>
      {hasRent(property) && (
        <div className="flex flex-col">
          <span className="font-manrope text-[10px] text-[#808080]">
            {RENT_LABEL}
          </span>
          <span className="font-manrope font-bold text-sm text-[#1a1a1a]">
            {rentPriceValue(property)}
          </span>
        </div>
      )}
    </div>
  </Link>
)

/* ── Loading skeleton ── */
const Skeleton = () => (
  <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-8 animate-pulse">
    <div className="h-4 w-64 bg-[#f2f2f2] rounded mb-6" />
    <div className="flex gap-6 mb-8">
      <div className="w-24 h-24 rounded-2xl bg-[#f2f2f2]" />
      <div className="flex-1 flex flex-col gap-2">
        <div className="h-6 w-48 bg-[#f2f2f2] rounded" />
        <div className="h-4 w-32 bg-[#f2f2f2] rounded" />
        <div className="h-4 w-64 bg-[#f2f2f2] rounded" />
      </div>
    </div>
    <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="aspect-[4/3] bg-[#f2f2f2] rounded-2xl" />
      ))}
    </div>
  </div>
)

export function AgencyDetailsPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [agency, setAgency] = useState<IAgency | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!id) return
    const found = MOCK_AGENCIES.find((a) => a.id === id) ?? null
    setAgency(found)
    setLoading(false)
  }, [id])

  const properties: IProperty[] = useMemo(() => {
    if (!agency) return []
    return agency.propertyIds
      .map((pid) => MOCK_PROPERTIES.find((p) => p.id === pid))
      .filter(Boolean) as IProperty[]
  }, [agency])

  if (loading)
    return (
      <MainLayout>
        <Skeleton />
      </MainLayout>
    )

  if (!agency) {
    return (
      <MainLayout>
        <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-8 flex flex-col items-center justify-center min-h-[400px] gap-4">
          <p className="font-manrope text-lg text-[#595959]">
            Imobiliaria nao encontrada.
          </p>
          <Link
            href="/anunciar"
            className="font-manrope text-sm font-medium text-[#298ee6] hover:underline"
          >
            Voltar para busca
          </Link>
        </div>
      </MainLayout>
    )
  }

  const handleContact = () => {
    const msg = encodeURIComponent(
      `Olá! Vi a ${agency.name} no portal ${getTenantConfig().branding.name} e gostaria de anunciar meu imóvel.`,
    )
    window.open(`https://wa.me/${agency.whatsapp}?text=${msg}`, '_blank')
  }

  return (
    <MainLayout>
      <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-6 sm:py-8">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-1.5 mb-6 text-sm font-manrope flex-wrap">
          <Link
            href="/"
            className="text-[#808080] hover:text-[#298ee6] transition-colors"
          >
            Inicio
          </Link>
          <ChevronRight12Regular className="text-[#d8d8d8] size-3" />
          <Link
            href="/anunciar"
            className="text-[#808080] hover:text-[#298ee6] transition-colors"
          >
            Anunciar
          </Link>
          <ChevronRight12Regular className="text-[#d8d8d8] size-3" />
          <span className="text-[#1a1a1a] font-medium">{agency.name}</span>
        </nav>

        {/* Back button */}
        <button
          type="button"
          onClick={() => router.back()}
          className="flex items-center gap-1.5 text-[#298ee6] font-manrope text-sm font-semibold hover:underline mb-6"
        >
          <BackIcon />
          Voltar
        </button>

        {/* ═══ Agency header ═══ */}
        <div className="flex flex-col sm:flex-row gap-6 mb-8 p-6 rounded-2xl border border-[#f2f2f2] bg-white shadow-sm">
          {/* Logo */}
          <div className="w-24 h-24 rounded-2xl overflow-hidden flex-shrink-0 bg-[#f2f2f2]">
            <img
              src={agency.logo}
              alt={agency.name}
              className="w-full h-full object-cover"
            />
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <h1 className="font-manrope text-2xl font-bold text-[#1a1a1a] mb-1">
              {agency.name}
            </h1>
            <p className="font-manrope text-sm text-[#808080] mb-3">
              {agency.creci}
            </p>

            <div className="flex flex-col gap-2 mb-4">
              <div className="flex items-center gap-2 text-[#595959]">
                <LocationIcon />
                <span className="font-manrope text-sm">
                  {agency.address} - {agency.city}/{agency.state}
                </span>
              </div>
              <div className="flex items-center gap-2 text-[#595959]">
                <PhoneIcon />
                <span className="font-manrope text-sm">{agency.phone}</span>
              </div>
              <div className="flex items-center gap-2 text-[#595959]">
                <EmailIcon />
                <span className="font-manrope text-sm">{agency.email}</span>
              </div>
            </div>

            <p className="font-manrope text-sm text-[#595959] leading-relaxed">
              {agency.description}
            </p>
          </div>

          {/* CTA */}
          <div className="flex flex-col gap-3 sm:self-center flex-shrink-0">
            <button
              type="button"
              onClick={handleContact}
              className="flex items-center justify-center gap-2 px-6 py-3.5 bg-[#25d366] hover:bg-[#20bd5a] text-white font-manrope font-semibold text-sm rounded-xl transition-colors whitespace-nowrap"
            >
              <WhatsAppIcon />
              Faca contato com a imobiliaria
            </button>
          </div>
        </div>

        {/* ═══ Properties ═══ */}
        <div className="mb-8">
          <h2 className="font-manrope text-xl font-bold text-[#1a1a1a] mb-6">
            Imoveis desta imobiliaria
            <span className="font-normal text-[#808080] text-base ml-2">
              ({properties.length}{' '}
              {properties.length === 1 ? 'imovel' : 'imoveis'})
            </span>
          </h2>

          {properties.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {properties.map((prop) => (
                <PropertyCard key={prop.id} property={prop} />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 gap-4 border border-[#f2f2f2] rounded-2xl">
              <p className="font-manrope text-sm text-[#808080]">
                Nenhum imovel cadastrado no momento.
              </p>
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  )
}
