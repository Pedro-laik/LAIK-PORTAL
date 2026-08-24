'use client'

import type { IProperty } from '@/domain/models'
import { MainLayout } from '@/presentation/layouts/MainLayout'
import { PropertyDetailsPage } from '@/presentation/pages/property/PropertyDetailsPage'

interface ImovelContentProps {
  initialProperty?: IProperty | null
}

export default function ImovelContent({ initialProperty }: ImovelContentProps) {
  return (
    <MainLayout>
      <PropertyDetailsPage initialProperty={initialProperty} />
    </MainLayout>
  )
}
