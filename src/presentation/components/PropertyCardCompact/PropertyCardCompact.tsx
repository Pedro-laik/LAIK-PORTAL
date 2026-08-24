import type { IProperty } from '@/domain/models'
import { PropertyHoverActions } from '@/presentation/components/PropertyHoverActions'
import { PropertyImage } from '@/presentation/components/PropertyImage'
import {
  BathroomIcon,
  BedroomIcon,
} from '@/presentation/components/icons/PropertyIcons'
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
import {
  Maximize16Regular,
  Resize16Regular,
  VehicleCar16Regular,
} from '@fluentui/react-icons'
import { formatPropertyTitle } from '@/presentation/utils/propertyTitle'
import { getTenantConfig } from '@/infra/config/tenant'
import Link from 'next/link'

interface PropertyCardCompactProps {
  property: IProperty
  sold?: boolean
  overlay?: React.ReactNode
  actions?: React.ReactNode
  /** Hide the hover action icons (useful on management pages like Descartados) */
  hideHoverActions?: boolean
}

export const PropertyCardCompact = ({
  property,
  sold,
  overlay,
  actions,
  hideHoverActions = false,
}: PropertyCardCompactProps) => {
  const { tenant } = getTenantConfig()
  const isSold = sold ?? property.sold

  return (
    <div className="flex flex-col gap-3 min-w-0">
      <Link
        href={`/imovel/${property.id}`}
        className="flex flex-col gap-3 group cursor-pointer"
      >
        {/* Image */}
        <div className="aspect-square relative rounded-2xl overflow-hidden">
          <PropertyImage
            src={property.image}
            title={property.title}
            className={`absolute inset-0 w-full h-full object-cover ${
              isSold ? 'grayscale' : ''
            }`}
          />

          {/* Badges */}
          {property.badges && property.badges.length > 0 && !isSold && (
            <div className="absolute top-0 left-0 right-0 p-3 flex gap-2 z-10">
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
                    <Resize16Regular className="size-4" />
                  )}
                  {badge}
                </span>
              ))}
            </div>
          )}

          {/* Sold overlay */}
          {isSold && (
            <div className="absolute inset-0 flex items-center justify-center rounded-2xl border-4 border-dashed border-white">
              <div className="absolute inset-0 bg-black/50 rounded-2xl" />
              <div className="absolute inset-0 bg-white mix-blend-color rounded-2xl" />
              <span className="relative font-['Arial_Black'] text-xl text-white">
                VENDIDO
              </span>
            </div>
          )}

          {/* Custom overlay (e.g. RASCUNHO) */}
          {overlay}

          {/* Hover action bar */}
          {!isSold && !hideHoverActions && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-all duration-200 translate-y-2 group-hover:translate-y-0 z-10">
              <PropertyHoverActions property={property} />
            </div>
          )}
        </div>

        {/* Title + Location */}
        <div className="flex flex-col gap-0.5">
          <p className="font-manrope font-bold text-sm leading-5 tracking-[-0.2px] text-[#1a1a1a] truncate">
            {formatPropertyTitle(property, tenant)}
          </p>
          <p className="font-manrope font-medium text-xs leading-4 text-[#808080] truncate">
            {property.location}
          </p>
        </div>

        {/* Specs — intervalo real do empreendimento ("25 a 40 m²") */}
        <div className="flex items-center gap-4">
          {areaRange(property) && (
            <div className="flex items-center gap-1.5">
              <Maximize16Regular className="size-4 text-[#595959]" />
              <span className="font-manrope font-medium text-xs leading-4 text-[#595959]">
                {areaRange(property)}
              </span>
            </div>
          )}
          {bedroomsRange(property) && (
            <div className="flex items-center gap-1.5">
              <BedroomIcon className="size-4 text-[#595959]" />
              <span className="font-manrope font-medium text-xs leading-4 text-[#595959]">
                {bedroomsRange(property)}
              </span>
            </div>
          )}
          {property.bathrooms > 0 && (
            <div className="flex items-center gap-1.5">
              <BathroomIcon className="size-4 text-[#595959]" />
              <span className="font-manrope font-medium text-xs leading-4 text-[#595959]">
                {property.bathrooms}
              </span>
            </div>
          )}
          {parkingRange(property) && (
            <div className="flex items-center gap-1.5">
              <VehicleCar16Regular className="size-4 text-[#595959]" />
              <span className="font-manrope font-medium text-xs leading-4 text-[#595959]">
                {parkingRange(property)}
              </span>
            </div>
          )}
        </div>

        {/* Prices — rótulos e "Sob consulta" via priceLabel.ts */}
        <div className="flex items-end w-full">
          <div className="flex-1 flex flex-col">
            <span className="font-manrope font-bold text-xs leading-4 text-[#1a1a1a]">
              {SALE_LABEL}
            </span>
            <span className="font-manrope font-bold text-sm leading-5 tracking-[-0.2px] text-[#1a1a1a]">
              {salePriceValue(property)}
            </span>
          </div>
          {hasRent(property) && (
            <div className="flex-1 flex flex-col">
              <span className="font-manrope font-bold text-xs leading-4 text-[#1a1a1a]">
                {RENT_LABEL}
              </span>
              <span className="font-manrope font-bold text-sm leading-5 tracking-[-0.2px] text-[#1a1a1a]">
                {rentPriceValue(property)}
              </span>
            </div>
          )}
        </div>
      </Link>

      {/* Optional action buttons (e.g. Restaurar) */}
      {actions}
    </div>
  )
}
