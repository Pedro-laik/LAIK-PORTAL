export type ChatMessageRole = 'user' | 'assistant'

/**
 * Assistente de chat.
 * - 'laik' = a IA do portal Laik, chamada "Laik" (roteia pro SDR de lançamentos)
 * - 'gaby' = assistente do tenant Abyara / lançamentos
 * - 'may'  = assistente de imóveis prontos (SDR próprio)
 */
export type AssistantKey = 'laik' | 'gaby' | 'may'

export interface IChatMessage {
  id: string
  role: ChatMessageRole
  content: string
  propertyIds?: string[]
  quickActions?: string[]
  timestamp: string
}

export interface IChatSession {
  id: string
  title: string
  messages: IChatMessage[]
  createdAt: string
  updatedAt: string
}

/* ─── Lya AI Chat Service Interface ─── */

export interface ILyaChatRequest {
  message: string
  sessionId?: string
  /** Qual assistente: 'gaby' (lançamentos, padrão) ou 'may' (imóveis prontos). */
  assistant?: AssistantKey
  /** Usuário logado no site (passou pelo login OTP). Habilita o handoff no SDR. */
  authenticated?: boolean
  /** Contato real do usuário logado (pro handoff/Sigavi). */
  name?: string
  phone?: string
  context?: {
    currentPage?: string
    activeFilters?: Record<string, string>
    propertyId?: string
  }
  history?: Array<{ role: ChatMessageRole; content: string }>
}

export interface ILyaChatResponse {
  message: string
  propertyIds?: string[]
  quickActions?: string[]
  sessionId?: string
  /** A IA quis acionar o corretor mas o lead não tem telefone verificado — o chat
   *  deve abrir o login neste momento (é a hora da conversão). */
  needsLogin?: boolean
}

export interface ILyaChatService {
  sendMessage(request: ILyaChatRequest): Promise<ILyaChatResponse>
  streamMessage?(
    request: ILyaChatRequest,
    onChunk: (chunk: string) => void,
    onDone: (response: ILyaChatResponse) => void,
    onError: (error: Error) => void,
  ): () => void // returns abort function
}
