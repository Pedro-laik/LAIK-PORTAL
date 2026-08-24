import type { IProperty } from '@/domain/models'

/**
 * Rótulos de preço do card e da ficha (pedido Abyara 04/08/2026 — Ygor).
 *
 * Regras, uma fonte só (antes o texto "Comprar" estava chumbado em 6 telas):
 *  - venda   → sempre "Venda a partir de" (o valor da planilha é o da menor
 *              tipologia; dizer "Comprar" sugeria preço fechado do imóvel).
 *  - locação → "Locação", e só aparece quando o imóvel TEM aluguel (dupla
 *              pretensão: pronto que vende e aluga).
 *  - sem valor numérico → "Sob consulta" (a planilha às vezes traz texto no
 *              lugar do preço, ex.: "Breve Lançamento").
 */
export const SALE_LABEL = 'Venda a partir de'
export const RENT_LABEL = 'Locação'
export const ON_REQUEST = 'Sob consulta'

/** Tem valor de verdade? (a planilha usa texto livre no campo de preço) */
export function hasPriceValue(price?: string): boolean {
  return /\d/.test(price || '')
}

/** Valor de venda pra exibição — o preço, ou "Sob consulta". */
export function salePriceValue(property: Pick<IProperty, 'salePrice'>): string {
  return hasPriceValue(property.salePrice) ? property.salePrice : ON_REQUEST
}

/** Imóvel de dupla pretensão (vende E aluga) → mostra os dois blocos. */
export function hasRent(property: Pick<IProperty, 'rentPrice'>): boolean {
  return hasPriceValue(property.rentPrice)
}

/** Valor de locação pra exibição (só chamar quando `hasRent` é true). */
export function rentPriceValue(property: Pick<IProperty, 'rentPrice'>): string {
  return hasPriceValue(property.rentPrice) ? property.rentPrice : ON_REQUEST
}
