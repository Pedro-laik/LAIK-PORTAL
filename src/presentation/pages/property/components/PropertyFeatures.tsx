'use client'

import { labelCaracteristica } from '@/presentation/config/characteristicLabels'
import { useSearchParams } from 'next/navigation'

interface PropertyFeaturesProps {
  amenities: string[]
  propertyType: string
  /** Características da UNIDADE (varanda, lavabo, etc.) — seção "do imóvel". */
  unitFeatures?: string[]
  /** When true, hides "Características do imóvel" and only shows condo features */
  condoOnly?: boolean
}

/** Uma característica pronta pra tela: `raw` é a chave da base, `label` o texto. */
interface Feature {
  raw: string
  label: string
}

/**
 * Traduz para o rótulo em português e só então deduplica.
 *
 * A ordem importa: a Kenlo manda chaves diferentes que viram o MESMO rótulo
 * (`laundry_room` e `has_laundry` → "Lavanderia"; `balcony` e `veranda` →
 * "Varanda"). Deduplicar antes de traduzir deixaria o item repetido na ficha.
 * O `raw` é preservado porque o destaque dos filtros compara com ele.
 */
const prepararFeatures = (list: string[] = []): Feature[] => {
  const seen = new Set<string>()
  const out: Feature[] = []
  for (const raw of list) {
    if (!raw) continue
    const label = labelCaracteristica(raw)
    const k = label
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toLowerCase()
      .trim()
    if (!k || seen.has(k)) continue
    seen.add(k)
    out.push({ raw, label })
  }
  return out
}

/* Fallback quando o imóvel não traz nenhuma característica */
const EmptyFeatures = () => (
  <p className="font-manrope text-sm text-[#808080] italic">
    Informação não disponível
  </p>
)

/* Simple stroke checkmark for normal features */
const CheckIcon = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 16 16"
    fill="none"
    className="flex-shrink-0"
  >
    <path
      d="M3 8.5l3 3 7-7"
      stroke="#29A366"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

/* Green filled circle checkmark for matched features */
const CheckCircleIcon = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    className="flex-shrink-0"
  >
    <path
      d="M12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2ZM15.2197 8.96967L10.75 13.4393L8.78033 11.4697C8.48744 11.1768 8.01256 11.1768 7.71967 11.4697C7.42678 11.7626 7.42678 12.2374 7.71967 12.5303L10.2197 15.0303C10.5126 15.3232 10.9874 15.3232 11.2803 15.0303L16.2803 10.0303C16.5732 9.73744 16.5732 9.26256 16.2803 8.96967C15.9874 8.67678 15.5126 8.67678 15.2197 8.96967Z"
      fill="#29A366"
    />
  </svg>
)

/* Feature list rendered in 2 columns with check icons */
const FeatureList = ({
  features,
  matchedFeatures,
}: { features: Feature[]; matchedFeatures: Set<string> }) => (
  <div className="grid grid-cols-2 gap-x-8 gap-y-2.5">
    {features.map(({ raw, label }) => {
      // Casa pelos dois: o filtro da URL pode trazer a chave da base ou o rótulo.
      const isMatched =
        matchedFeatures.has(raw.toLowerCase()) ||
        matchedFeatures.has(label.toLowerCase())
      return isMatched ? (
        <div
          key={raw}
          className="flex items-center gap-2 bg-[#D6F5E6] rounded-full px-3 py-1.5"
        >
          <CheckCircleIcon />
          <span className="font-manrope text-sm text-[#29A366] font-medium">
            {label}
          </span>
        </div>
      ) : (
        <div key={raw} className="flex items-center gap-2">
          <CheckIcon />
          <span className="font-manrope text-sm text-[#595959]">{label}</span>
        </div>
      )
    })}
  </div>
)

export const PropertyFeatures = ({
  amenities,
  propertyType,
  unitFeatures = [],
  condoOnly = false,
}: PropertyFeaturesProps) => {
  const searchParams = useSearchParams()

  // Get active amenity filters from URL search params
  const activeAmenityFilters = new Set(
    (searchParams.get('amenities') || '')
      .split(',')
      .filter(Boolean)
      .map((a) => a.trim().toLowerCase()),
  )

  const isCondoType = ['apartamento', 'cobertura', 'comercial'].includes(
    propertyType,
  )

  // As `amenities` que temos são TODAS áreas comuns (condomínio) — vão inteiras
  // para "Características do condomínio" (dedup tolerante a acento/maiúscula).
  const condoFeatures = isCondoType ? prepararFeatures(amenities) : []

  // "Características do imóvel" = features da UNIDADE (varanda, lavabo, infra
  // ar-cond, etc.), vindas de `unitFeatures`. Vazio → seção escondida.
  const propertyFeatures = prepararFeatures(unitFeatures)

  return (
    <div className="flex flex-col gap-8">
      {/* Características do imóvel (unidade) — só aparece quando há dado real de
          unidade. Sem isso, escondemos a seção (nada de "não disponível"). */}
      {!condoOnly && propertyFeatures.length > 0 && (
        <div className="flex flex-col gap-4">
          <h2 className="font-manrope text-lg font-bold text-[#1a1a1a]">
            Características do imóvel
          </h2>
          <FeatureList
            features={propertyFeatures}
            matchedFeatures={activeAmenityFilters}
          />
        </div>
      )}

      {/* Condo features — só renderiza a seção p/ tipos com condomínio */}
      {isCondoType && (
        <div className="flex flex-col gap-4">
          <h2 className="font-manrope text-lg font-bold text-[#1a1a1a]">
            Características do condomínio
          </h2>
          {condoFeatures.length > 0 ? (
            <FeatureList
              features={condoFeatures}
              matchedFeatures={activeAmenityFilters}
            />
          ) : (
            <EmptyFeatures />
          )}
        </div>
      )}
    </div>
  )
}
