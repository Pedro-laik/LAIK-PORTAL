/**
 * Faixas de preço do filtro (pedido Abyara 04/08/2026 — Ygor).
 *
 * FONTE ÚNICA: o hero da home (`HeroSection`) e a barra de filtros da busca
 * (`SearchFilterBar`) liam duas listas iguais, mantidas à mão. Agora as duas
 * importam daqui — mudar faixa é mudar UM lugar.
 *
 * Os limites são inclusivos nas duas pontas (o gateway filtra
 * `minPrice <= preço <= maxPrice`), então faixas vizinhas compartilham o valor de
 * corte de propósito: um imóvel de exatamente R$ 400.000 aparece na faixa de
 * baixo e na de cima. É melhor do que o contrário — cair num buraco entre
 * "até 399.000" e "de 400.000" e desaparecer da busca.
 */
export interface PriceRange {
  value: string
  label: string
  min?: number
  max?: number
}

export const PRICE_RANGES: PriceRange[] = [
  { value: 'ate-399k', label: 'Até R$ 399.000', max: 400000 },
  {
    value: '400k-700k',
    label: 'De R$ 400.000 a R$ 700.000',
    min: 400000,
    max: 700000,
  },
  {
    value: '700k-1m',
    label: 'De R$ 700.000 a R$ 1 milhão',
    min: 700000,
    max: 1000000,
  },
  {
    value: '1m-2m',
    label: 'De R$ 1 milhão a R$ 2 milhões',
    min: 1000000,
    max: 2000000,
  },
  {
    value: '2m-4m',
    label: 'De R$ 2 milhões a R$ 4 milhões',
    min: 2000000,
    max: 4000000,
  },
  { value: 'acima-4m', label: 'Acima de R$ 4 milhões', min: 4000000 },
]

/** Opções pros dropdowns (`{ value, label }`). */
export const PRICE_OPTIONS = PRICE_RANGES.map(({ value, label }) => ({
  value,
  label,
}))

/** value → limites, pra montar os params `minPrice`/`maxPrice` da busca. */
export const PRICE_MAP: Record<string, { min?: number; max?: number }> =
  Object.fromEntries(
    PRICE_RANGES.map(({ value, min, max }) => [value, { min, max }]),
  )
