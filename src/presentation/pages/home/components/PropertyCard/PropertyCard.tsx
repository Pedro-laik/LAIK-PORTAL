import type { IProperty } from '@/domain/models'
import { Logo } from '@/presentation/components/Logo/Logo'
import { PropertyHoverActions } from '@/presentation/components/PropertyHoverActions'
import { PropertyImage } from '@/presentation/components/PropertyImage'
import {
  RENT_LABEL,
  SALE_LABEL,
  hasRent,
  rentPriceValue,
  salePriceValue,
} from '@/presentation/utils/priceLabel'
import {
  areaRange,
  bedroomsRange,
  parkingRange,
} from '@/presentation/utils/propertyRange'
import { formatPropertyTitle } from '@/presentation/utils/propertyTitle'
import { getTenantConfig } from '@/infra/config/tenant'
import Link from 'next/link'

interface PropertyCardProps {
  property: IProperty
}

const AreaIcon = () => (
  <svg className="text-[#595959]" width="16" height="16" viewBox="0 0 16 16" fill="none">
    <path
      d="M2 2h4v1H3.707l3.647 3.646-.708.708L3 3.707V6H2V2zM14 14h-4v-1h2.293l-3.647-3.646.708-.708L13 12.293V10h1v4z"
      fill="currentColor"
    />
  </svg>
)

const BedroomIcon = () => (
  <svg className="text-[#595959]" width="16" height="16" viewBox="0 0 16 16" fill="none">
    <path
      d="M3 3a1 1 0 0 0-1 1v3h12V5a1 1 0 0 0-1-1h-4v2.5a.5.5 0 0 1-1 0V3H3zM2 8v3.5a.5.5 0 0 0 1 0V11h10v.5a.5.5 0 0 0 1 0V8H2z"
      fill="currentColor"
    />
  </svg>
)

const BathroomIcon = () => (
  <svg className="text-[#595959]" width="16" height="16" viewBox="0 0 16 16" fill="none">
    <path
      d="M4 2a1 1 0 0 0-1 1v5H2v3a3 3 0 0 0 2.05 2.842.5.5 0 1 0 .3-.954A2 2 0 0 1 3 10v-2h10v2a2 2 0 0 1-1.35 1.888.5.5 0 1 0 .3.954A3 3 0 0 0 14 10V8h-1V5a1 1 0 0 0-1-1H8.5v1.5a.5.5 0 0 1-1 0V4H4V3h2.5a.5.5 0 0 0 0-1H4z"
      fill="currentColor"
    />
  </svg>
)

const ParkingIcon = () => (
  <svg className="text-[#595959]" width="16" height="16" viewBox="0 0 16 16" fill="none">
    <path
      d="M3.5 2A1.5 1.5 0 0 0 2 3.5v9A1.5 1.5 0 0 0 3.5 14h9a1.5 1.5 0 0 0 1.5-1.5v-9A1.5 1.5 0 0 0 12.5 2h-9zM6 5h2.5a2 2 0 0 1 0 4H7v2.5a.5.5 0 0 1-1 0V5zm1 3h1.5a1 1 0 0 0 0-2H7v2z"
      fill="currentColor"
    />
  </svg>
)

// Marca d'água = o logo Abyara (vetor branco; vira o PNG oficial se logoSrc setado).
const Watermark = () => (
  <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-black/25 px-3 py-1.5 rounded-md pointer-events-none">
    <Logo variant="light" size="sm" />
  </div>
)

export const PropertyCard = ({ property }: PropertyCardProps) => {
  const { tenant } = getTenantConfig()
  
  return (
    <Link
      href={`/imovel/${property.id}`}
      prefetch={false}
      className="flex flex-col gap-4 flex-1 min-w-0 group cursor-pointer no-underline"
    >
      {/* Thumbnail */}
      <div className="aspect-square relative rounded-3xl overflow-hidden p-2">
        <PropertyImage
          src={property.image}
          title={property.title}
          className="absolute inset-0 w-full h-full object-cover rounded-3xl"
          draggable={false}
        />

        {/* Tags */}
        {property.badges && property.badges.length > 0 && (
          <div className="absolute top-0 left-0 right-0 p-4 flex gap-2 z-10">
            {property.badges.map((badge) => (
              <span
                key={badge}
                className={`flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium leading-4 ${
                  badge === 'Exclusivo'
                    ? 'bg-[#404040] text-white'
                    : 'bg-[#f2f2f2] text-[#1a1a1a]'
                }`}
              >
                {badge === 'Exclusivo' && (
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <circle cx="8" cy="8" r="8" fill="#D4A843" />
                    <path
                      d="M4.5 8.5L6.5 10.5L11.5 5.5"
                      stroke="white"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
                {badge}
              </span>
            ))}
          </div>
        )}

        {/* Watermark */}
        {/* Marca d'água só sobre foto real (sobre o placeholder fica ilegível) */}
        {property.image && <Watermark />}

        {/* Hover action bar */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-all duration-200 translate-y-2 group-hover:translate-y-0 z-10">
          <PropertyHoverActions property={property} />
        </div>

        {/* Sold overlay */}
        {property.sold && (
          <div className="absolute inset-0 flex items-center justify-center rounded-3xl">
            <div className="absolute inset-0 bg-black/50 rounded-3xl" />
            <div className="absolute inset-0 bg-white mix-blend-color rounded-3xl" />
            <span className="relative font-['Arial_Black'] text-xl sm:text-2xl text-white tracking-wider">
              VENDIDO
            </span>
          </div>
        )}
      </div>

      {/* Title + Location */}
      <div className="flex flex-col">
        <p className="font-bold text-base leading-6 tracking-[-0.4px] text-[#1a1a1a]">
          {formatPropertyTitle(property, tenant)}
        </p>
        <p className="font-medium text-xs leading-4 text-[#595959]">
          {property.location}
        </p>
      </div>

      {/* Info icons */}
      {/* Especificações — intervalo real do empreendimento ("25 a 40 m²") */}
      <div className="flex items-center gap-6">
        {areaRange(property) && (
          <div className="flex items-center gap-2">
            <AreaIcon />
            <span className="font-medium text-xs leading-4 text-[#595959]">
              {areaRange(property)}
            </span>
          </div>
        )}
        {bedroomsRange(property) && (
          <div className="flex items-center gap-2">
            <BedroomIcon />
            <span className="font-medium text-xs leading-4 text-[#595959]">
              {bedroomsRange(property)}
            </span>
          </div>
        )}
        {property.bathrooms > 0 && (
          <div className="flex items-center gap-2">
            <BathroomIcon />
            <span className="font-medium text-xs leading-4 text-[#595959]">
              {property.bathrooms}
            </span>
          </div>
        )}
        {parkingRange(property) && (
          <div className="flex items-center gap-2">
            <ParkingIcon />
            <span className="font-medium text-xs leading-4 text-[#595959]">
              {parkingRange(property)}
            </span>
          </div>
        )}
      </div>

      {/* Prices — "Venda a partir de" sempre (sem valor → "Sob consulta");
          "Locação" só na dupla pretensão. Regra em priceLabel.ts. */}
      <div className="flex items-end w-full">
        <div className="flex-1 flex flex-col">
          <span className="font-bold text-xs leading-4 text-[#1a1a1a]">
            {SALE_LABEL}
          </span>
          <span className="font-bold text-base leading-6 tracking-[-0.4px] text-[#1a1a1a]">
            {salePriceValue(property)}
          </span>
        </div>
        {hasRent(property) && (
          <div className="flex-1 flex flex-col">
            <span className="font-bold text-xs leading-4 text-[#1a1a1a]">
              {RENT_LABEL}
            </span>
            <span className="font-bold text-base leading-6 tracking-[-0.4px] text-[#1a1a1a]">
              {rentPriceValue(property)}
            </span>
          </div>
        )}
      </div>
    </Link>
  )
}
