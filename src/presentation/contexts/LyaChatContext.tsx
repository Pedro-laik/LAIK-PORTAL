'use client'

import { createContext, useContext, useMemo } from 'react'
import type { ILyaChatService } from '@/domain/models/chat'
import { SiteChatService } from '@/infra/gateways/SiteChatService'

const LyaChatContext = createContext<ILyaChatService | null>(null)

interface LyaChatProviderProps {
  service?: ILyaChatService
  children: React.ReactNode
}

/**
 * Provider for the Lya AI chat service.
 *
 * By default uses the MockLyaChatService. To connect a real API:
 * ```tsx
 * import { LyaApiChatService } from '@/infra/gateways/LyaApiChatService'
 *
 * const lyaService = new LyaApiChatService({
 *   baseUrl: process.env.NEXT_PUBLIC_LYA_API_URL!,
 *   apiKey: process.env.NEXT_PUBLIC_LYA_API_KEY,
 * })
 *
 * <LyaChatProvider service={lyaService}>
 *   <App />
 * </LyaChatProvider>
 * ```
 */
export const LyaChatProvider = ({ service, children }: LyaChatProviderProps) => {
  const chatService = useMemo(() => service ?? new SiteChatService(), [service])

  return (
    <LyaChatContext.Provider value={chatService}>
      {children}
    </LyaChatContext.Provider>
  )
}

export const useLyaChatService = (): ILyaChatService => {
  const service = useContext(LyaChatContext)
  if (!service) {
    throw new Error('useLyaChatService must be used within a LyaChatProvider')
  }
  return service
}
