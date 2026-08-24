'use client'

import { PropertyHoverActions } from '@/presentation/components/PropertyHoverActions/PropertyHoverActions'
import type { IProperty } from '@/domain/models'

interface PropertyActionBarProps {
  property: IProperty
}

export const PropertyActionBar = ({ property }: PropertyActionBarProps) => {
  // Fica à direita da barra da Gaby (centralizada, vai até ~centro+340px).
  // Em centro+300 ela colava por cima do chat; empurrei p/ centro+360 (folga após
  // a borda do chat) e só exibo no xl+ (≥1280), onde há espaço à direita — em telas
  // menores não cabem as duas lado a lado sem sobrepor.
  return (
    <div className="fixed bottom-6 z-30 hidden xl:block" style={{ left: 'calc(50% + 360px)' }}>
      <PropertyHoverActions property={property} size="lg" />
    </div>
  )
}
