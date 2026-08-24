import type { ILyaChatRequest, ILyaChatResponse, ILyaChatService } from '@/domain/models/chat'

interface LyaApiConfig {
  baseUrl: string
  apiKey?: string
  headers?: Record<string, string>
}

/**
 * Real API implementation of the Lya AI chat service.
 *
 * Connect to your AI backend by providing the baseUrl and optional apiKey.
 *
 * Expected API contract:
 *
 * POST {baseUrl}/chat
 * Headers: { Authorization: `Bearer ${apiKey}`, Content-Type: 'application/json' }
 * Body: ILyaChatRequest
 * Response: ILyaChatResponse
 *
 * POST {baseUrl}/chat/stream (optional - for streaming)
 * Same headers and body, returns SSE stream
 *
 * Usage:
 * ```ts
 * const service = new LyaApiChatService({
 *   baseUrl: 'https://api.mobi.com/v1/lya',
 *   apiKey: process.env.NEXT_PUBLIC_LYA_API_KEY,
 * })
 * ```
 */
export class LyaApiChatService implements ILyaChatService {
  private config: LyaApiConfig

  constructor(config: LyaApiConfig) {
    this.config = config
  }

  private getHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...this.config.headers,
    }
    if (this.config.apiKey) {
      headers['Authorization'] = `Bearer ${this.config.apiKey}`
    }
    return headers
  }

  async sendMessage(request: ILyaChatRequest): Promise<ILyaChatResponse> {
    const response = await fetch(`${this.config.baseUrl}/chat`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(request),
    })

    if (!response.ok) {
      throw new Error(`Lya API error: ${response.status} ${response.statusText}`)
    }

    return response.json()
  }

  streamMessage(
    request: ILyaChatRequest,
    onChunk: (chunk: string) => void,
    onDone: (response: ILyaChatResponse) => void,
    onError: (error: Error) => void,
  ): () => void {
    const controller = new AbortController()

    const run = async () => {
      try {
        const response = await fetch(`${this.config.baseUrl}/chat/stream`, {
          method: 'POST',
          headers: this.getHeaders(),
          body: JSON.stringify(request),
          signal: controller.signal,
        })

        if (!response.ok) {
          throw new Error(`Lya API stream error: ${response.status}`)
        }

        const reader = response.body?.getReader()
        if (!reader) throw new Error('No readable stream')

        const decoder = new TextDecoder()
        let fullMessage = ''

        while (true) {
          const { done, value } = await reader.read()
          if (done) break

          const chunk = decoder.decode(value, { stream: true })
          const lines = chunk.split('\n').filter((l) => l.startsWith('data: '))

          for (const line of lines) {
            const data = line.slice(6) // remove "data: "
            if (data === '[DONE]') {
              onDone({ message: fullMessage, sessionId: request.sessionId })
              return
            }
            try {
              const parsed = JSON.parse(data)
              if (parsed.content) {
                fullMessage += parsed.content
                onChunk(parsed.content)
              }
              if (parsed.propertyIds) {
                onDone({
                  message: fullMessage,
                  propertyIds: parsed.propertyIds,
                  sessionId: parsed.sessionId ?? request.sessionId,
                })
                return
              }
            } catch {
              // Non-JSON chunk, treat as plain text
              fullMessage += data
              onChunk(data)
            }
          }
        }

        onDone({ message: fullMessage, sessionId: request.sessionId })
      } catch (err) {
        if (controller.signal.aborted) return
        onError(err instanceof Error ? err : new Error(String(err)))
      }
    }

    run()
    return () => controller.abort()
  }
}
