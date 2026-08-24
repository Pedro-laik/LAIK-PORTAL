'use client'

import { ProjectDetailsPage } from '@/presentation/pages/project/ProjectDetailsPage'
import { MainLayout } from '@/presentation/layouts/MainLayout'

export default function ProjetoContent() {
  return (
    <MainLayout>
      <ProjectDetailsPage />
    </MainLayout>
  )
}
