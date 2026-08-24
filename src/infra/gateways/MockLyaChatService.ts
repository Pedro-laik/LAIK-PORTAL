import type { ILyaChatRequest, ILyaChatResponse, ILyaChatService } from '@/domain/models/chat'
import { MOCK_PROPERTIES } from '@/infra/mocks'

const MOCK_RESPONSES = [
  { trigger: /apartamento|apto/i, text: 'Encontrei alguns apartamentos que podem te interessar! Veja as opções:', withProperties: true },
  { trigger: /casa/i, text: 'Achei ótimas casas para você! Confira:', withProperties: true },
  { trigger: /vila madalena|pinheiros|perdizes/i, text: 'Excelente escolha de bairro! Separei imóveis nessa região:', withProperties: true },
  { trigger: /preco|preço|valor|quanto/i, text: 'Os valores variam bastante. Posso filtrar por uma faixa específica?', withProperties: false },
  { trigger: /imovel|imóvel/i, text: 'Separei alguns imóveis que podem te interessar!', withProperties: true },
  { trigger: /visita|agendar|agenda/i, text: 'Posso agendar uma visita para você! Qual imóvel te interessou?', withProperties: false },
  { trigger: /comprar|compra/i, text: 'Ótimo! Encontrei opções de compra na sua região de interesse:', withProperties: true },
  { trigger: /alugar|aluguel/i, text: 'Separei algumas opções de aluguel para você:', withProperties: true },
]
const DEFAULT_RESPONSE = 'Entendi! Posso ajudar você a encontrar o imóvel ideal. Me conte mais sobre o que procura — bairro, tipo de imóvel, faixa de preço...'

function getRandomPropertyIds(count: number): string[] {
  const shuffled = [...MOCK_PROPERTIES].sort(() => Math.random() - 0.5)
  return shuffled.slice(0, count).map((p) => p.id)
}

/**
 * Mock implementation of the Lya AI chat service.
 * Replace this class with a real API implementation when connecting to the AI backend.
 *
 * Usage:
 * ```ts
 * // Mock (current)
 * const service = new MockLyaChatService()
 *
 * // Real API (future)
 * const service = new LyaApiChatService({ baseUrl: 'https://api.mobi.com/lya', apiKey: '...' })
 * ```
 */
export class MockLyaChatService implements ILyaChatService {
  async sendMessage(request: ILyaChatRequest): Promise<ILyaChatResponse> {
    // Simulate network latency
    await new Promise((resolve) => setTimeout(resolve, 800 + Math.random() * 700))

    const userMessage = request.message

    for (const response of MOCK_RESPONSES) {
      if (response.trigger.test(userMessage)) {
        return {
          message: response.text,
          propertyIds: response.withProperties ? getRandomPropertyIds(2) : undefined,
          sessionId: request.sessionId ?? crypto.randomUUID(),
        }
      }
    }

    return {
      message: DEFAULT_RESPONSE,
      sessionId: request.sessionId ?? crypto.randomUUID(),
    }
  }
}
