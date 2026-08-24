import Link from 'next/link'
import type { IProperty } from '@/domain/models'
import { formatPropertyTitle } from '@/presentation/utils/propertyTitle'
import { getTenantConfig } from '@/infra/config/tenant'

interface PropertyRecommendationCardProps {
  property: IProperty
}

export const PropertyRecommendationCard = ({
  property,
}: PropertyRecommendationCardProps) => {
  const { tenant } = getTenantConfig()

  return (
    <Link
      href={`/imovel/${property.id}`}
      className="flex gap-3 bg-white border border-[#d8d8d8] rounded-xl p-3 hover:shadow-md transition-shadow no-underline"
    >
      <img
        src={property.image}
        alt={property.title}
        className="w-20 h-20 rounded-xl object-cover flex-shrink-0"
      />
      <div className="flex flex-col justify-between min-w-0 flex-1 py-0.5">
        <div>
          <p className="font-bold text-sm text-[#1a1a1a] leading-5 truncate">
            {formatPropertyTitle(property, tenant)}
          </p>
          <p className="text-xs text-[#595959] leading-4 truncate">
            {property.location}
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs text-[#595959]">
          {property.area > 0 && <span>{property.area}m²</span>}
          {property.bedrooms > 0 && (
            <span>
              {property.bedrooms} quarto{property.bedrooms > 1 ? 's' : ''}
            </span>
          )}
          {property.parking > 0 && (
            <span>
              {property.parking} vaga{property.parking > 1 ? 's' : ''}
            </span>
          )}
        </div>
        <div className="flex items-center justify-between">
          <span className="font-bold text-sm text-[#1a1a1a]">
            {property.salePrice || property.rentPrice}
          </span>
          <span className="text-xs text-[#298ee6] font-semibold">
            Ver detalhes
          </span>
        </div>
      </div>
    </Link>
  )
}
