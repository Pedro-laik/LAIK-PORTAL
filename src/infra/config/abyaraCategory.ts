import type { PropertyCategory, PropertyStage } from '@/domain/models'

/**
 * Camada de mapeamento TEMPORÁRIA (Abyara): a planilha não tem um campo
 * explícito "pronto vs lançamento". Inferimos pelo `entrega`:
 *  - "Pronto" / "Pronto para morar"                       → pronto (entregue)
 *  - "Breve Lançamento" / "Lançamento" (sem data)          → lançamento
 *  - data de entrega FUTURA ("Mar/28", "12/27")            → lançamento
 *  - data de entrega JÁ PASSADA (mês/ano <= hoje)          → pronto
 *  - vazio/desconhecido                                    → lançamento (maioria do estoque)
 *
 * Regra da data (pedido Abyara): se a data de entrega já ultrapassou o mês/ano
 * atual, o imóvel conta como PRONTO — ex.: entrega "Mar/2026" com hoje em
 * abril/2026 já é pronto.
 *
 * ⚠️ Substituir por um campo real do backend/planilha quando existir.
 */

// Abreviações de mês pt-BR → índice 1..12.
const MONTHS_PT: Record<string, number> = {
  jan: 1,
  fev: 2,
  mar: 3,
  abr: 4,
  mai: 5,
  jun: 6,
  jul: 7,
  ago: 8,
  set: 9,
  out: 10,
  nov: 11,
  dez: 12,
}

/** Normaliza ano de 2 dígitos ("28") p/ 4 dígitos (2028). */
function normalizeYear(raw: string): number {
  const n = Number(raw)
  return raw.length <= 2 ? 2000 + n : n
}

/**
 * Extrai {ano, mês} de uma string de entrega. Formatos suportados:
 *  - "Mar/28", "mar/2026" (mês pt-BR + ano)
 *  - "03/28", "12/2027"   (mês numérico + ano)
 * Retorna null quando não há data reconhecível (ex.: "Pronto", "Breve", vazio).
 */
export function parseEntregaDate(
  entrega?: string,
): { year: number; month: number } | null {
  const e = (entrega || '').toLowerCase().trim()
  if (!e) return null

  // Mês pt-BR + ano. A planilha escreve de três formas: "mar/28", "abr./28" e
  // "Ago27" (sem separador) — a barra é OPCIONAL. Exigi-la fazia "Ago27" não
  // parsear e o imóvel cair no rótulo/categoria errados.
  const named = e.match(/([a-zç]{3,})\.?\/?\s?(\d{2,4})/)
  if (named) {
    const month = MONTHS_PT[named[1].slice(0, 3)]
    if (month) return { year: normalizeYear(named[2]), month }
  }

  // Mês numérico + ano: "03/28", "12/2027"
  const numeric = e.match(/(\d{1,2})\/(\d{2,4})/)
  if (numeric) {
    const month = Number(numeric[1])
    if (month >= 1 && month <= 12)
      return { year: normalizeYear(numeric[2]), month }
  }

  return null
}

/** Data de entrega já passou (ou é o mês corrente)? Base p/ "virou pronto". */
function deliveryHasPassed(entrega: string, now: Date): boolean {
  const parsed = parseEntregaDate(entrega)
  if (!parsed) return false
  const curYear = now.getFullYear()
  const curMonth = now.getMonth() + 1
  return (
    parsed.year < curYear ||
    (parsed.year === curYear && parsed.month <= curMonth)
  )
}

export function isLancamento(
  p: { entrega?: string },
  now: Date = new Date(),
): boolean {
  const e = (p.entrega || '').toLowerCase().trim()
  if (!e) return true
  if (/pronto/.test(e)) return false
  // Data de entrega que já passou → conta como pronto (pedido Abyara).
  if (deliveryHasPassed(e, now)) return false
  if (/lan[çc]amento|breve/.test(e)) return true
  // Data de entrega futura ("mar/28", "12/27") → ainda não habitado.
  if (parseEntregaDate(e)) return true
  return true
}

export function categoryOf(
  p: { entrega?: string },
  now: Date = new Date(),
): PropertyCategory {
  return isLancamento(p, now) ? 'lancamentos' : 'prontos'
}

// Critério "em obras" (pedido Abyara, 10/ago/2026): entrega dentro de 1 ano e
// meio (18 meses) a partir de hoje. Antes disso — e não sendo "breve
// lançamento" explícito — considerar Lançamento.
const OBRAS_THRESHOLD_MONTHS = 18

function monthsUntil(
  target: { year: number; month: number },
  now: Date,
): number {
  const curYear = now.getFullYear()
  const curMonth = now.getMonth() + 1
  return (target.year - curYear) * 12 + (target.month - curMonth)
}

/**
 * Estágio da obra — fonte única do badge e do filtro por aba.
 *  - 'pronto': já entregue.
 *  - 'breve': veio "Breve Lançamento" explícito na planilha.
 *  - 'obras': entrega dentro de 18 meses.
 *  - 'lancamento': entrega além de 18 meses, sem data, ou sem info nenhuma.
 */
export function stageOf(
  p: { entrega?: string },
  now: Date = new Date(),
): PropertyStage {
  const e = (p.entrega || '').toLowerCase().trim()
  if (!isLancamento(p, now)) return 'pronto'
  if (/breve/.test(e)) return 'breve'
  const parsed = parseEntregaDate(e)
  if (parsed && monthsUntil(parsed, now) <= OBRAS_THRESHOLD_MONTHS)
    return 'obras'
  return 'lancamento'
}

const STAGE_LABELS: Record<PropertyStage, string> = {
  breve: 'Breve Lançamento',
  lancamento: 'Lançamento',
  obras: 'Em obras',
  pronto: 'Pronto',
}

/**
 * Rótulo de estágio pro badge do card — substitui a data crua da planilha
 * (ex.: "Jun/27") que antes ia direto pro badge sem dizer o que ela significa.
 */
export function stageLabel(
  p: { entrega?: string },
  now: Date = new Date(),
): string {
  return STAGE_LABELS[stageOf(p, now)]
}

/**
 * Filtra pela aba de estágio. Aceita um estágio ou uma LISTA — uma aba pode
 * juntar vários (no portal Laik, "Lançamentos" = breve + lançamento + obras).
 */
export function matchesStage(
  p: { entrega?: string },
  stage?: PropertyStage | PropertyStage[],
  now: Date = new Date(),
): boolean {
  if (!stage) return true
  const atual = stageOf(p, now)
  return Array.isArray(stage) ? stage.includes(atual) : atual === stage
}

/**
 * Ordem de exibição dos destaques na busca (pedido Abyara):
 * Breve Lançamento (0) → Lançamento (1) → Em obras (2) → Pronto (3). Menor =
 * aparece antes.
 */
const STAGE_ORDER: Record<PropertyStage, number> = {
  breve: 0,
  lancamento: 1,
  obras: 2,
  pronto: 3,
}

export function stageRank(
  p: { entrega?: string },
  now: Date = new Date(),
): number {
  return STAGE_ORDER[stageOf(p, now)]
}

/** Usado pelo gateway pra filtrar a lista quando o usuário escolhe a categoria. */
export function matchesCategory(
  p: { entrega?: string },
  category?: PropertyCategory,
): boolean {
  if (!category) return true
  return categoryOf(p) === category
}
