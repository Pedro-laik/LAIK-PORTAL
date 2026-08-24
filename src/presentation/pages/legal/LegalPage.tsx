'use client'

import { getTenantConfig } from '@/infra/config/tenant'
import { MainLayout } from '@/presentation/layouts/MainLayout'

interface LegalSection {
  heading: string
  body: string
}

interface LegalPageProps {
  /** Rótulo curto acima do título (ex.: 'Jurídico') */
  eyebrow: string
  /** Título principal da página */
  title: string
  /** Parágrafo de introdução */
  intro: string
  /** Seções de texto. `body` respeita quebras de linha (\n). */
  sections: LegalSection[]
  /**
   * Data de atualização (ex.: '7 de maio de 2025'). Sem ela, a linha some — é de
   * propósito: só exibimos data que corresponda a uma revisão real do documento.
   */
  updatedAt?: string
  /** True = conteúdo jurídico oficial (esconde o aviso de placeholder). */
  official?: boolean
}

export function LegalPage({
  eyebrow,
  title,
  intro,
  sections,
  updatedAt,
  official = false,
}: LegalPageProps) {
  const { branding } = getTenantConfig()

  return (
    <MainLayout>
      <div className="mx-auto max-w-3xl px-4 lg:px-8">
        <section className="py-16 lg:py-24">
          <p className="mb-4 font-manrope text-sm font-semibold uppercase tracking-widest text-[#808080]">
            {eyebrow}
          </p>
          <h1 className="mb-6 font-manrope text-4xl font-bold leading-tight text-[#1a1a1a] lg:text-5xl">
            {title}
          </h1>
          <p className="font-manrope text-lg leading-relaxed text-[#595959]">
            {intro}
          </p>
          {/* Só com data REAL. Antes o default era `new Date()`, então /termos —
              que não passa `updatedAt` — anunciava "Última atualização: <hoje>" e
              a data mudava sozinha todo dia. Documento jurídico que se diz revisado
              diariamente é pior que documento sem data. */}
          {updatedAt && (
            <p className="mt-4 font-manrope text-sm text-[#808080]">
              Última atualização: {updatedAt}
            </p>
          )}

          {/* Aviso de placeholder — só quando NÃO é o conteúdo oficial */}
          {!official && (
            <div className="mt-8 rounded-xl border border-[#f2f2f2] bg-[#fafafa] p-4">
              <p className="font-manrope text-sm text-[#595959]">
                Este é um texto provisório (placeholder). O conteúdo jurídico
                definitivo de {branding.legalName} será publicado nesta página.
              </p>
            </div>
          )}

          <div className="mt-12 space-y-10">
            {sections.map((section) => (
              <div key={section.heading}>
                <h2 className="mb-3 font-manrope text-xl font-semibold text-[#1a1a1a]">
                  {section.heading}
                </h2>
                <p className="whitespace-pre-line font-manrope text-base leading-relaxed text-[#595959]">
                  {section.body}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </MainLayout>
  )
}
