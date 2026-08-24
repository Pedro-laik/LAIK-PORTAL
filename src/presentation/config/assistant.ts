import type { AssistantKey } from '@/domain/models/chat'
import { getTenantConfig } from '@/infra/config/tenant'

export type { AssistantKey }

export interface AssistantIdentity {
  key: AssistantKey
  /** Nome de exibição (navbar do chat, saudação, alt do avatar). */
  name: string
  /** Caminho do avatar em /public. */
  avatarSrc: string
}

// Fonte ÚNICA da identidade de cada assistente (nome + avatar). Antes esse mapa
// estava duplicado em ~6 componentes ('may' ? '/mai.png' : '/gaby-avatar.png').
const IDENTITIES: Record<AssistantKey, AssistantIdentity> = {
  laik: { key: 'laik', name: 'Laik', avatarSrc: '/laik-avatar.svg' },
  gaby: { key: 'gaby', name: 'Gaby', avatarSrc: '/gaby-avatar.png' },
  may: { key: 'may', name: 'May', avatarSrc: '/mai.png' },
}

/** Identidade (nome + avatar) de um assistente. */
export function assistantIdentity(key: AssistantKey): AssistantIdentity {
  return IDENTITIES[key]
}

/**
 * `value` é uma chave de assistente conhecida?
 *
 * Existe porque o evento `assistant-change` chega do DOM como `unknown` e os
 * componentes validavam com `a !== 'gaby' && a !== 'may'` — um literal duplicado
 * que silenciosamente rejeitava qualquer assistente novo (foi o que aconteceu
 * quando a Laik entrou). Valida contra o MAPA, então nasce certo pra próxima.
 */
export function isAssistantKey(value: unknown): value is AssistantKey {
  return typeof value === 'string' && value in IDENTITIES
}

/**
 * Assistente PADRÃO do tenant ativo: 'laik' no portal Laik, 'may' no Prontos,
 * 'gaby' no Abyara/lançamentos.
 *
 * Client-safe: `getTenantConfig()` resolve por `NEXT_PUBLIC_TENANT`, que o Next
 * inlina no bundle. A troca dinâmica gaby↔may (evento `assistant-change`,
 * prop `forcedAssistant`) continua funcionando POR CIMA deste padrão.
 */
export function defaultAssistant(): AssistantKey {
  return getTenantConfig().defaultAssistant
}

/** Atalho: identidade do assistente padrão do tenant ativo. */
export function defaultAssistantIdentity(): AssistantIdentity {
  return assistantIdentity(defaultAssistant())
}
