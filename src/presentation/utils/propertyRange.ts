import type { IProperty } from '@/domain/models'

/**
 * Intervalos do empreendimento pro card e pra ficha — "25 a 40 m²", "1 a 3"
 * (pedido Abyara 04/08/2026 — Ygor, modelo apto.vc: "79 a 215 m²", "2 a 5").
 *
 * Quando o imóvel tem uma tipologia só (ou o gateway não preenche os min/max),
 * cai no valor único — nada de "40 a 40 m²".
 */

/**
 * "25 a 40" / "40" / '' quando não há número.
 *
 * `0` é valor VÁLIDO no piso (studio = 0 dorm, empreendimento sem vaga na menor
 * tipologia): "0 a 2" é a informação certa. Por isso o teste é por `undefined`,
 * não por falsy — tratar 0 como ausente fazia o card de 0-a-2 dorms dizer "2".
 */
export function formatRange(min?: number, max?: number): string {
  const lo = Number.isFinite(min) ? Number(min) : undefined
  const hi = Number.isFinite(max) ? Number(max) : undefined
  if (lo === undefined && hi === undefined) return ''
  if (lo === undefined) return String(hi)
  if (hi === undefined) return String(lo)
  if (lo === hi) return String(hi)
  return `${lo} a ${hi}`
}

/** Área: "25 a 40 m²" (usa `area` quando não há intervalo). */
export function areaRange(
  property: Pick<IProperty, 'area' | 'areaMin' | 'areaMax'>,
  unit = 'm²',
): string {
  const max = property.areaMax ?? property.area
  if (!max) return '' // sem metragem na planilha → não inventa "0 m²"
  const text =
    formatRange(property.areaMin || undefined, property.areaMax) ||
    String(property.area)
  return `${text} ${unit}`
}

/** Dormitórios: "1 a 3". Vazio quando o empreendimento é só studio (0 dorm). */
export function bedroomsRange(
  property: Pick<IProperty, 'bedrooms' | 'bedroomsMin' | 'bedroomsMax'>,
): string {
  const min = property.bedroomsMin ?? property.bedrooms
  const max = property.bedroomsMax ?? property.bedrooms
  if (!max) return '' // 0 dorm em todas as tipologias (studio) → não mostra
  return formatRange(min, max)
}

/** Vagas: "0 a 2". Vazio quando nenhuma tipologia tem vaga. */
export function parkingRange(
  property: Pick<IProperty, 'parking' | 'parkingMin' | 'parkingMax'>,
): string {
  const min = property.parkingMin ?? property.parking
  const max = property.parkingMax ?? property.parking
  if (!max) return ''
  return formatRange(min, max)
}

/** "2 tipologias" / "" quando é uma só. Usado no selo do card. */
export function typologyBadge(
  property: Pick<IProperty, 'typologyCount' | 'typologies'>,
): string {
  const n = property.typologies?.length || property.typologyCount || 1
  return n > 1 ? `${n} tipologias` : ''
}
