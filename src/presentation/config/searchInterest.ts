/**
 * Opções de "Interesse" (estágio da obra) e "Tipo" (intenção de compra) da barra
 * de busca — pedido Abyara 04/08/2026 (Ygor).
 *
 * ⚠️ POR QUE ALGUMAS OPÇÕES AINDA NÃO FILTRAM
 * A planilha não classifica "breve lançamento vs em obras" nem "moradia vs
 * investimento", e o critério é decisão da Abyara (reunião de 05/08/2026 —
 * ex.: "6 meses pós-lançamento ainda é lançamento?", "2 anos e meio pra entrega
 * conta como em obras?"). O Ygor autorizou por escrito: *"pode deixar o filtro
 * ativo na barra de filtros mas sem puxar imóveis por enquanto"*.
 *
 * Então: as opções aparecem e são clicáveis; as marcadas com `pending: true` NÃO
 * entram na query enquanto a flag abaixo estiver desligada.
 *
 * COMO LIGAR DEPOIS DA REUNIÃO (é só aqui, sem tocar em tela):
 *   1. `STAGE_FILTER_ENABLED = true` liga "Breve lançamento" e "Em obras";
 *   2. `PURPOSE_FILTER_ENABLED = true` liga "Moradia" e "Investimento";
 *   3. implemente o critério em `src/infra/config/abyaraCategory.ts` (o
 *      `stageRank()` já separa breve / lançamento / pronto) e, pra
 *      moradia/investimento, a planilha já traz `tier_especifico` — que tem o
 *      valor "investidor" em parte das linhas — e `mcmv`.
 */

/** Liga o filtro de estágio (Breve lançamento / Em obras) de verdade. */
export const STAGE_FILTER_ENABLED = false

/** Liga o filtro de intenção (Moradia / Investimento) de verdade. */
export const PURPOSE_FILTER_ENABLED = false

export interface SearchOption {
  value: string
  label: string
  /** Aparece na UI mas ainda não filtra (aguarda critério da Abyara). */
  pending?: boolean
}

/**
 * "Interesse" = estágio. `lancamentos` e `prontos` já filtram de verdade (viram
 * `?category=`); `breve` e `obras` estão pendentes de critério.
 */
export const INTEREST_OPTIONS: SearchOption[] = [
  { value: 'breve', label: 'Breve lançamento', pending: true },
  { value: 'lancamentos', label: 'Lançamentos' },
  { value: 'obras', label: 'Em obras', pending: true },
  { value: 'prontos', label: 'Prontos' },
]

/**
 * "Tipo" = intenção de uso, os dois nomes que a Abyara pediu. O tipo de imóvel
 * (residencial/comercial, casa/apartamento…) continua disponível no drawer
 * "Filtros", que é onde ele já existia com mais precisão.
 */
export const PURPOSE_OPTIONS: SearchOption[] = [
  { value: 'moradia', label: 'Moradia', pending: true },
  { value: 'investimento', label: 'Investimento', pending: true },
]

/** Esta opção já filtra de verdade? (respeita as flags acima) */
export function isInterestActive(option: SearchOption): boolean {
  return !option.pending || STAGE_FILTER_ENABLED
}

export function isPurposeActive(option: SearchOption): boolean {
  return !option.pending || PURPOSE_FILTER_ENABLED
}

/**
 * Traduz a opção de Interesse escolhida no param de busca (`category`).
 * Devolve null quando a opção ainda não filtra — a busca sai sem o filtro, que é
 * o comportamento combinado com o Ygor ("sem puxar imóveis por enquanto").
 */
export function categoryParamFor(value?: string): string | null {
  if (!value) return null
  const option = INTEREST_OPTIONS.find((o) => o.value === value)
  if (!option || !isInterestActive(option)) return null
  // Com a flag ligada, breve/obras são subconjuntos de lançamento até o critério
  // da Abyara virar código em abyaraCategory.ts.
  if (value === 'breve' || value === 'obras') return 'lancamentos'
  return value
}
