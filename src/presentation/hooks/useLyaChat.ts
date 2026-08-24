'use client'

import type {
  ChatMessageRole,
  IChatMessage,
  ILyaChatRequest,
} from '@/domain/models/chat'
import { useLyaChatService } from '@/presentation/contexts/LyaChatContext'
import { useCallback, useRef, useState } from 'react'

function createMessage(
  role: ChatMessageRole,
  content: string,
  propertyIds?: string[],
): IChatMessage {
  return {
    id: crypto.randomUUID(),
    role,
    content,
    propertyIds,
    timestamp: new Date().toISOString(),
  }
}

interface UseLyaChatOptions {
  context?: ILyaChatRequest['context']
  /** 'may' na aba Prontos; 'gaby' (padrão) no resto. Roteia o SDR no BFF. */
  assistant?: ILyaChatRequest['assistant']
  /** Dados do usuário logado (habilita handoff no SDR + manda contato real). */
  auth?: { authenticated?: boolean; name?: string; phone?: string }
}

export function useLyaChat(options?: UseLyaChatOptions) {
  const service = useLyaChatService()
  const [messages, setMessages] = useState<IChatMessage[]>([])
  const [isTyping, setIsTyping] = useState(false)
  const [error, setError] = useState<string | null>(null)
  /** A IA pediu handoff sem telefone verificado → exigir login agora. */
  const [needsLogin, setNeedsLogin] = useState(false)
  const sessionIdRef = useRef<string | undefined>(undefined)
  const abortRef = useRef<(() => void) | null>(null)

  const sendMessage = useCallback(
    async (content: string) => {
      setError(null)
      const userMsg = createMessage('user', content)
      setMessages((prev) => [...prev, userMsg])
      setIsTyping(true)

      try {
        const history = messages.map((m) => ({
          role: m.role,
          content: m.content,
        }))

        const request: ILyaChatRequest = {
          message: content,
          sessionId: sessionIdRef.current,
          assistant: options?.assistant,
          authenticated: options?.auth?.authenticated,
          name: options?.auth?.name,
          phone: options?.auth?.phone,
          context: options?.context,
          history,
        }

        // Try streaming first, fall back to regular send
        if (service.streamMessage) {
          await new Promise<void>((resolve, reject) => {
            const streamingMsg = createMessage('assistant', '')
            setMessages((prev) => [...prev, streamingMsg])

            abortRef.current = service.streamMessage!(
              request,
              (chunk) => {
                setMessages((prev) => {
                  const updated = [...prev]
                  const last = updated[updated.length - 1]
                  if (last?.role === 'assistant') {
                    updated[updated.length - 1] = {
                      ...last,
                      content: last.content + chunk,
                    }
                  }
                  return updated
                })
              },
              (response) => {
                sessionIdRef.current = response.sessionId
                setMessages((prev) => {
                  const updated = [...prev]
                  const last = updated[updated.length - 1]
                  if (last?.role === 'assistant') {
                    updated[updated.length - 1] = {
                      ...last,
                      content: response.message,
                      propertyIds: response.propertyIds,
                    }
                  }
                  return updated
                })
                setIsTyping(false)
                abortRef.current = null
                resolve()
              },
              (err) => {
                setIsTyping(false)
                abortRef.current = null
                reject(err)
              },
            )
          })
        } else {
          const response = await service.sendMessage(request)
          sessionIdRef.current = response.sessionId
          const assistantMsg = createMessage(
            'assistant',
            response.message,
            response.propertyIds,
          )
          setMessages((prev) => [...prev, assistantMsg])
          setIsTyping(false)
          // A IA tentou acionar o corretor sem telefone verificado: o painel do
          // chat precisa abrir o login agora (é o momento da conversão).
          if (response.needsLogin) setNeedsLogin(true)
        }
      } catch (err) {
        setIsTyping(false)
        const errorMessage =
          err instanceof Error ? err.message : 'Erro ao enviar mensagem'
        setError(errorMessage)
        const errorMsg = createMessage(
          'assistant',
          'Desculpe, ocorreu um erro. Tente novamente.',
        )
        setMessages((prev) => [...prev, errorMsg])
      }
    },
    [
      messages,
      options?.context,
      options?.assistant,
      options?.auth?.authenticated,
      options?.auth?.name,
      options?.auth?.phone,
      service,
    ],
  )

  const reset = useCallback(() => {
    abortRef.current?.()
    abortRef.current = null
    setMessages([])
    setIsTyping(false)
    setError(null)
    setNeedsLogin(false)
    sessionIdRef.current = undefined
  }, [])

  const abort = useCallback(() => {
    abortRef.current?.()
    abortRef.current = null
    setIsTyping(false)
  }, [])

  return {
    messages,
    isTyping,
    error,
    needsLogin,
    sendMessage,
    reset,
    abort,
  }
}
