/**
 * Sugestão contextual do card fechado da Gaby/May, baseada no evento de
 * navegação mais recente (não mais rotativa por tempo). Mesma frase é usada
 * como placeholder do card fechado e como chip contextual ao abrir o chat.
 */

export type ChatSuggestionContext =
  | { type: 'default' }
  | { type: 'prontos' }
  | { type: 'neighborhood'; neighborhood: string; maxPrice?: number }
  | { type: 'property'; title: string; revisit?: boolean }
  | { type: 'no-results' }
  | { type: 'viewed-multiple' }

/** "2000000" → "R$ 2 milhões" / "500000" → "R$ 500 mil" / senão valor cheio. */
function formatRoundedPrice(value: number): string {
  if (value >= 1_000_000 && value % 1_000_000 === 0) {
    const millions = value / 1_000_000
    return `R$ ${millions} milh${millions === 1 ? 'ão' : 'ões'}`
  }
  if (value >= 1_000 && value % 1_000 === 0) {
    return `R$ ${value / 1_000} mil`
  }
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  })
}

export function buildChatSuggestion(ctx: ChatSuggestionContext): string {
  switch (ctx.type) {
    case 'prontos':
      return 'Veja apartamentos prontos para morar'
    case 'neighborhood':
      return ctx.maxPrice
        ? `Veja imóveis em ${ctx.neighborhood} até ${formatRoundedPrice(ctx.maxPrice)}`
        : `Compare projetos em ${ctx.neighborhood}`
    case 'property':
      return ctx.revisit
        ? `Continue de onde parou: ${ctx.title}`
        : `Saiba mais sobre ${ctx.title}`
    case 'no-results':
      return 'Não achou o que queria? Me conta o que você procura'
    case 'viewed-multiple':
      return 'Compare os imóveis que você viu'
    default:
      return 'Encontre o imóvel ideal para você'
  }
}
