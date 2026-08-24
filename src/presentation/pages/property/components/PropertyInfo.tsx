import type { IProperty } from '@/domain/models'
import {
  AreaUtilIcon,
  BanheirosIcon,
  QuartosIcon,
  VagasIcon,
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

interface PropertyInfoProps {
  property: IProperty
}

export const PropertyInfo = ({ property }: PropertyInfoProps) => {
  // Dupla pretensão (vende E aluga) → mostra os dois blocos de preço.
  const showRent = hasRent(property)
  // Fee items WITHOUT valor do m² (shown separately under Comprar)
  const feeItems: { label: string; value: string }[] = []
  if (property.condominiumFee)
    feeItems.push({ label: 'Condomínio', value: property.condominiumFee })
  if (property.iptu) feeItems.push({ label: 'IPTU', value: property.iptu })
  if (property.seguroFianca)
    feeItems.push({ label: 'Seguro fiança', value: property.seguroFianca })
  if (property.seguroIncendio)
    feeItems.push({ label: 'Seguro incêndio', value: property.seguroIncendio })

  // Calculate pacote locação (sum of rent + condo + iptu)
  const hasPacoteLocacao =
    property.rentPrice && (property.condominiumFee || property.iptu)

  const parseCurrency = (val?: string): number => {
    if (!val) return 0
    return Number(val.replace(/[^\d,]/g, '').replace(',', '.')) || 0
  }

  const pacoteTotal = hasPacoteLocacao
    ? parseCurrency(property.rentPrice) +
      parseCurrency(property.condominiumFee) +
      parseCurrency(property.iptu)
    : 0

  const formatCurrency = (val: number): string =>
    val.toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    })

  return (
    <div className="flex flex-col gap-6">
      {/* ── Prices + fees ── */}
      <div className="flex flex-col gap-1">
        {/* ── MOBILE: stacked vertical layout ── */}
        <div className="sm:hidden flex flex-col gap-4">
          {/* Venda — sempre "Venda a partir de"; sem valor → "Sob consulta" */}
          <div className="flex flex-col">
            <span className="font-manrope text-sm font-medium text-[#808080]">
              {SALE_LABEL}
            </span>
            <span className="font-manrope text-[28px] font-bold text-[#1a1a1a] leading-tight">
              {salePriceValue(property)}
            </span>
            {property.valorM2 && (
              <span className="font-manrope text-sm text-[#808080] mt-0.5">
                Valor do m² {property.valorM2}
              </span>
            )}
            {!showRent && (
              <span className="font-manrope text-xs text-[#a0a0a0] italic mt-0.5">
                Valores sujeitos a disponibilidade
              </span>
            )}
          </div>

          {/* Locação — só na dupla pretensão */}
          {showRent && (
            <div className="flex flex-col">
              <span className="font-manrope text-sm font-medium text-[#808080]">
                {RENT_LABEL}
              </span>
              <span className="font-manrope text-[28px] font-bold text-[#1a1a1a] leading-tight">
                {rentPriceValue(property)}
              </span>
            </div>
          )}

          {/* Fee breakdown */}
          {feeItems.length > 0 && (
            <div className="flex items-center flex-wrap gap-x-2 gap-y-1 text-sm text-[#595959] font-manrope">
              {feeItems.map((item, i) => (
                <span key={item.label} className="flex items-center gap-2">
                  {i > 0 && <span className="text-[#808080]">•</span>}
                  <span>
                    {item.label}{' '}
                    <strong className="text-[#1a1a1a]">{item.value}</strong>
                  </span>
                </span>
              ))}
            </div>
          )}

          {/* Pacote locação */}
          {hasPacoteLocacao && pacoteTotal > 0 && (
            <p className="font-manrope text-base font-bold text-[#1a1a1a]">
              Pacote locação {formatCurrency(pacoteTotal)}
            </p>
          )}
        </div>

        {/* ── DESKTOP: side-by-side layout (unchanged) ── */}
        <div className="hidden sm:block">
          <div className="flex items-baseline gap-12 flex-wrap">
            <div className="flex flex-col">
              <span className="font-manrope text-sm font-medium text-[#808080]">
                {SALE_LABEL}
              </span>
              <span className="font-manrope text-2xl font-bold text-[#1a1a1a]">
                {salePriceValue(property)}
              </span>
              {!showRent && (
                <span className="font-manrope text-xs text-[#a0a0a0] italic mt-0.5">
                  Valores sujeitos a disponibilidade
                </span>
              )}
            </div>
            {showRent && (
              <div className="flex flex-col">
                <span className="font-manrope text-sm font-medium text-[#808080]">
                  {RENT_LABEL}
                </span>
                <span className="font-manrope text-2xl font-bold text-[#1a1a1a]">
                  {rentPriceValue(property)}
                </span>
              </div>
            )}
          </div>

          {/* Fee breakdown */}
          {(feeItems.length > 0 || property.valorM2) && (
            <div className="flex items-center flex-wrap gap-x-2 gap-y-1 text-sm text-[#595959] font-manrope mt-1">
              {feeItems.map((item, i) => (
                <span key={item.label} className="flex items-center gap-2">
                  {i > 0 && <span className="text-[#808080]">•</span>}
                  <span>
                    {item.label}{' '}
                    <strong className="text-[#1a1a1a]">{item.value}</strong>
                  </span>
                </span>
              ))}
              {property.valorM2 && (
                <span className="flex items-center gap-2">
                  {feeItems.length > 0 && (
                    <span className="text-[#808080]">•</span>
                  )}
                  <span>
                    Valor do m²{' '}
                    <strong className="text-[#1a1a1a]">
                      {property.valorM2}
                    </strong>
                  </span>
                </span>
              )}
            </div>
          )}

          {/* Pacote locação */}
          {hasPacoteLocacao && pacoteTotal > 0 && (
            <p className="font-manrope text-base font-bold text-[#1a1a1a] mt-2">
              Pacote locação {formatCurrency(pacoteTotal)}
            </p>
          )}
        </div>
      </div>

      {/* Location card */}
      <div
        className="relative w-full rounded-2xl overflow-hidden"
        style={{ maxWidth: '746px', height: '105.48px', marginBottom: '0' }}
      >
        {/* Map background pattern */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(135deg, #e8f0e4 0%, #dce8d8 25%, #f0f0e4 50%, #e4ecd0 75%, #f0ece4 100%)',
          }}
        >
          <svg
            className="absolute inset-0 w-full h-full opacity-60"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <pattern
                id="mini-streets"
                x="0"
                y="0"
                width="80"
                height="80"
                patternUnits="userSpaceOnUse"
              >
                <line
                  x1="0"
                  y1="40"
                  x2="80"
                  y2="40"
                  stroke="#fff"
                  strokeWidth="6"
                  opacity="0.7"
                />
                <line
                  x1="40"
                  y1="0"
                  x2="40"
                  y2="80"
                  stroke="#fff"
                  strokeWidth="4"
                  opacity="0.5"
                />
                <line
                  x1="0"
                  y1="20"
                  x2="80"
                  y2="20"
                  stroke="#fff"
                  strokeWidth="2"
                  opacity="0.3"
                />
                <line
                  x1="20"
                  y1="0"
                  x2="20"
                  y2="80"
                  stroke="#fff"
                  strokeWidth="2"
                  opacity="0.3"
                />
                <line
                  x1="0"
                  y1="60"
                  x2="80"
                  y2="60"
                  stroke="#fff"
                  strokeWidth="2"
                  opacity="0.3"
                />
                <line
                  x1="60"
                  y1="0"
                  x2="60"
                  y2="80"
                  stroke="#fff"
                  strokeWidth="2"
                  opacity="0.3"
                />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#mini-streets)" />
            <path
              d="M0,100 Q150,80 300,110 Q450,130 600,90"
              fill="none"
              stroke="#b8d4e8"
              strokeWidth="25"
              opacity="0.4"
            />
          </svg>
        </div>

        {/* Address card overlay */}
        <div className="absolute inset-0 z-10" style={{ padding: '16px 20px' }}>
          <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-sm h-full flex items-center px-5 gap-4">
            <div className="flex-shrink-0">
              <svg
                className="text-[#1a1a1a]"
                width="28"
                height="28"
                viewBox="0 0 20 20"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M13 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm-1 0a2 2 0 1 0-4 0 2 2 0 0 0 4 0Zm2.95 4.96a7 7 0 1 0-9.9 0l1.52 1.5 2.04 1.98.14.12a2 2 0 0 0 2.64-.12l2.43-2.37 1.13-1.12Zm-9.2-9.2a6 6 0 0 1 8.67 8.3l-.18.19-1.32 1.3-2.23 2.17-.09.08a1 1 0 0 1-1.2 0l-.1-.08-2.97-2.9-.58-.57-.17-.18a6 6 0 0 1 .17-8.31Z"
                  fill="currentColor"
                />
              </svg>
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-manrope text-xs font-medium text-[#808080] uppercase tracking-wider mb-0.5">
                Localização
              </p>
              <p className="font-manrope text-sm font-semibold text-[#1a1a1a] leading-tight truncate">
                {property.address} - {property.neighborhood} - {property.city}/
                {property.state}
              </p>
            </div>
            <div className="flex-shrink-0 text-[#c0c0c0]">
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M8.47 4.22a.75.75 0 0 0 0 1.06L15.19 12l-6.72 6.72a.75.75 0 1 0 1.06 1.06l7.25-7.25a.75.75 0 0 0 0-1.06L9.53 4.22a.75.75 0 0 0-1.06 0Z"
                  fill="currentColor"
                />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Specs row — intervalo do empreendimento ("25 a 40 m²", "1 a 3 quartos").
          2-col grid no mobile, flex row no desktop. */}
      <div className="grid grid-cols-2 sm:flex sm:items-center gap-4 sm:gap-6">
        {areaRange(property) && (
          <div className="flex items-center gap-2">
            <AreaUtilIcon className="w-8 h-8 text-[#1a1a1a] shrink-0" />
            <span className="font-manrope text-sm text-[#595959]">
              {areaRange(property)}
            </span>
          </div>
        )}
        {bedroomsRange(property) && (
          <div className="flex items-center gap-2">
            <QuartosIcon className="w-8 h-8 text-[#1a1a1a] shrink-0" />
            <span className="font-manrope text-sm text-[#595959]">
              {bedroomsRange(property)}{' '}
              {(property.bedroomsMax ?? property.bedrooms) === 1
                ? 'quarto'
                : 'quartos'}
            </span>
          </div>
        )}
        {property.bathrooms > 0 && (
          <div className="flex items-center gap-2">
            <BanheirosIcon className="w-8 h-8 text-[#1a1a1a] shrink-0" />
            <span className="font-manrope text-sm text-[#595959]">
              {property.bathrooms}{' '}
              {property.bathrooms === 1 ? 'banheiro' : 'banheiros'}
            </span>
          </div>
        )}
        {parkingRange(property) && (
          <div className="flex items-center gap-2">
            <VagasIcon className="w-8 h-8 text-[#1a1a1a] shrink-0" />
            <span className="font-manrope text-sm text-[#595959]">
              {parkingRange(property)}{' '}
              {(property.parkingMax ?? property.parking) === 1
                ? 'vaga'
                : 'vagas'}
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
