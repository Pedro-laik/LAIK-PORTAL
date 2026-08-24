'use client'

import type { IChatMessage } from '@/domain/models/chat'
import { MOCK_PROPERTIES } from '@/infra/mocks'
import { defaultAssistantIdentity } from '@/presentation/config/assistant'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ChatInput, ChatMessageBubble, LyaAvatar } from './components'

const MOCK_RESPONSES = [
  {
    trigger: /apartamento|apto/i,
    text: 'Encontrei alguns apartamentos que podem te interessar! Veja as opções:',
    withProperties: true,
  },
  {
    trigger: /casa/i,
    text: 'Achei ótimas casas para você! Confira:',
    withProperties: true,
  },
  {
    trigger: /vila madalena|pinheiros|perdizes/i,
    text: 'Excelente escolha de bairro! Separei imóveis nessa região:',
    withProperties: true,
  },
  {
    trigger: /preco|preço|custa|valor|quanto/i,
    text: 'Os valores variam bastante dependendo da região e tipo de imóvel. Na zona oeste de SP, apartamentos de 2 quartos variam de R$ 300 mil a R$ 1,5 milhão para compra, e de R$ 2.000 a R$ 8.000 para aluguel. Posso filtrar por uma faixa específica?',
    withProperties: false,
  },
  {
    trigger: /piscina|churrasqueira|academia/i,
    text: 'Ótimo! Vou buscar imóveis com essa comodidade para você:',
    withProperties: true,
  },
  {
    trigger: /imovel|imóvel|imóveis|imoveis/i,
    text: 'Separei alguns imóveis que podem te interessar! Veja:',
    withProperties: true,
  },
  {
    trigger: /alugar|aluguel/i,
    text: 'Encontrei ótimas opções para alugar! Confira:',
    withProperties: true,
  },
  {
    trigger: /comprar|compra/i,
    text: 'Achei ótimas opções para compra! Veja as minhas sugestões:',
    withProperties: true,
  },
]

const DEFAULT_RESPONSE =
  'Entendi! Posso ajudar você a encontrar o imóvel ideal. Me conte mais sobre o que procura: tipo de imóvel, região, faixa de preço ou número de quartos.'

const QUICK_SUGGESTIONS = [
  'Quero comprar um apartamento',
  'Buscar imóveis na Vila Madalena',
  'Me ajude a encontrar casas com piscina',
  'Quanto custa alugar em Pinheiros?',
]

function getRandomProperties(count: number): string[] {
  const shuffled = [...MOCK_PROPERTIES].sort(() => Math.random() - 0.5)
  return shuffled.slice(0, count).map((p) => p.id)
}

function generateResponse(userMessage: string): {
  text: string
  propertyIds?: string[]
} {
  for (const response of MOCK_RESPONSES) {
    if (response.trigger.test(userMessage)) {
      return {
        text: response.text,
        propertyIds: response.withProperties
          ? getRandomProperties(2 + Math.floor(Math.random() * 2))
          : undefined,
      }
    }
  }
  return { text: DEFAULT_RESPONSE }
}

function createMessage(
  role: 'user' | 'assistant',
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

export const LyaPage = () => {
  const { name: assistantName } = defaultAssistantIdentity()
  const [messages, setMessages] = useState<IChatMessage[]>([])
  const [isTyping, setIsTyping] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const initialQueryHandled = useRef(false)

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages, isTyping, scrollToBottom])

  const sendMessage = useCallback((content: string) => {
    const userMsg = createMessage('user', content)
    setMessages((prev) => [...prev, userMsg])
    setIsTyping(true)

    setTimeout(() => {
      const { text, propertyIds } = generateResponse(content)
      const assistantMsg = createMessage('assistant', text, propertyIds)
      setMessages((prev) => [...prev, assistantMsg])
      setIsTyping(false)
    }, 1000)
  }, [])

  useEffect(() => {
    if (initialQueryHandled.current) return
    const q = searchParams.get('q')
    if (q) {
      initialQueryHandled.current = true
      router.replace(pathname)
      sendMessage(q)
    }
  }, [searchParams, router, pathname, sendMessage])

  const handleQuickSuggestion = (suggestion: string) => {
    sendMessage(suggestion)
  }

  const hasMessages = messages.length > 0

  return (
    <div className="flex flex-col h-[calc(100vh-72px)] bg-white">
      {/* Header */}
      <div className="flex items-center gap-3 px-6 py-4 border-b border-[#d8d8d8]">
        <LyaAvatar size="md" />
        <div>
          <h1 className="font-bold text-lg text-[#1a1a1a] font-[Manrope] leading-tight">
            {assistantName}
          </h1>
          <p className="text-xs text-[#808080] font-[Manrope]">
            Sua assistente imobiliária com IA
          </p>
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto">
        {!hasMessages ? (
          /* Welcome State */
          <div className="flex flex-col items-center justify-center h-full px-6 py-12">
            <LyaAvatar size="lg" />
            <h2 className="mt-6 text-2xl font-bold text-[#1a1a1a] font-[Manrope]">
              Olá! Eu sou a {assistantName}
            </h2>
            <p className="mt-2 text-base text-[#595959] font-[Manrope] text-center">
              Sua assistente imobiliária com IA
            </p>
            <p className="mt-1 text-sm text-[#808080] font-[Manrope] text-center max-w-md">
              Posso ajudar você a encontrar o imóvel perfeito, tirar dúvidas
              sobre preços, bairros e muito mais.
            </p>

            {/* Quick Suggestions */}
            <div className="flex flex-wrap justify-center gap-2 mt-8 max-w-lg">
              {QUICK_SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => handleQuickSuggestion(suggestion)}
                  className="px-4 py-2.5 bg-[#f2f2f2] hover:bg-[#e5e5e5] text-sm text-[#1a1a1a] font-[Manrope] rounded-full transition-colors border border-[#d8d8d8]"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : (
          /* Messages */
          <div className="flex flex-col gap-4 px-6 py-4">
            {messages.map((msg) => (
              <ChatMessageBubble key={msg.id} message={msg} />
            ))}
            {isTyping && (
              <div className="flex gap-2 items-start">
                <LyaAvatar size="sm" />
                <div className="bg-[#f2f2f2] rounded-2xl rounded-bl-md px-4 py-3">
                  <div className="flex gap-1">
                    <span className="w-2 h-2 bg-[#808080] rounded-full animate-bounce [animation-delay:0ms]" />
                    <span className="w-2 h-2 bg-[#808080] rounded-full animate-bounce [animation-delay:150ms]" />
                    <span className="w-2 h-2 bg-[#808080] rounded-full animate-bounce [animation-delay:300ms]" />
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input */}
      <ChatInput onSend={sendMessage} disabled={isTyping} />
    </div>
  )
}
