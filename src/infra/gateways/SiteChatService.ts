import type {
  ILyaChatRequest,
  ILyaChatResponse,
  ILyaChatService,
} from '@/domain/models/chat'

/**
 * Chat da Gaby no site. Chama o BFF `/api/chat` (server-side), que repassa pro
 * SDR_LAIK `/site/chat` com a apikey secreta. SEM streaming de propósito: o BFF
 * devolve a mensagem completa e o hook (useLyaChat) cai no `sendMessage`.
 */
export class SiteChatService implements ILyaChatService {
  async sendMessage(request: ILyaChatRequest): Promise<ILyaChatResponse> {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    })
    if (!res.ok) {
      throw new Error(`Chat API error: ${res.status}`)
    }
    return res.json() as Promise<ILyaChatResponse>
  }
}
