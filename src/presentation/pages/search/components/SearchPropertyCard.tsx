import type { IProperty } from '@/domain/models'
import { PropertyCard } from '@/presentation/pages/home/components/PropertyCard/PropertyCard'

interface SearchPropertyCardProps {
  property: IProperty
}

export const SearchPropertyCard = ({ property }: SearchPropertyCardProps) => (
  <PropertyCard property={property} />
)
