'use client'

import type { IProperty } from '@/domain/models'
import type { AssistantKey, IChatMessage } from '@/domain/models/chat'
import { getTenantConfig } from '@/infra/config/tenant'
import { MOCK_PROPERTIES } from '@/infra/mocks'
import {
  assistantIdentity,
  defaultAssistant,
} from '@/presentation/config/assistant'
import { chatIdeas } from '@/presentation/config/chatIdeas'
import { useProfile } from '@/presentation/contexts/ProfileContext'
import { usePropertyActions } from '@/presentation/contexts/PropertyActionsContext'
import { useLyaChat } from '@/presentation/hooks/useLyaChat'
import { salePriceValue } from '@/presentation/utils/priceLabel'
import { Dismiss24Regular, Send24Regular } from '@fluentui/react-icons'
import Link from 'next/link'
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react'

/**
 * Renderiza o texto do assistente tratando o markdown (inconsistente) do SDR:
 *  - bullets "* "/"- " no início de linha viram "• " (tira o asterisco de lista);
 *  - ênfase *nome* ou **nome** (nome do empreendimento) perde os asteriscos e
 *    vira um LINK (Next) que abre o empreendimento no site (busca por nome) e
 *    fecha o chat. Só visual — nada muda no SDR.
 */
function renderAssistantText(
  content: string,
  onOpenChat: () => void,
): ReactNode[] {
  // 1) bullets no começo de linha → "• " (remove o "* "/"- " de lista)
  const cleaned = content.replace(/(^|\n)[ \t]*[*-][ \t]+/g, '$1• ')
  // 2) ênfase simples/dupla (nome do empreendimento). Segmentos ímpares = nome.
  return cleaned.split(/\*{1,2}([^*\n]+?)\*{1,2}/g).map((part, i) => {
    if (i % 2 === 1) {
      const name = part.trim()
      return (
        <Link
          // biome-ignore lint/suspicious/noArrayIndexKey: split estável por render
          key={i}
          href={`/busca?query=${encodeURIComponent(name)}`}
          onClick={onOpenChat}
          className="inline font-bold text-[#298ee6] hover:underline"
        >
          {part}
        </Link>
      )
    }
    // biome-ignore lint/suspicious/noArrayIndexKey: split estável por render
    return <span key={i}>{part}</span>
  })
}

/* ─── Avatar ───
 * `key` no src remonta o <img> quando troca Gaby ↔ May → o pop roda de novo. */
const LyaPanelAvatar = ({
  size = 40,
  assistant,
}: { size?: number; assistant?: AssistantKey }) => {
  const { name, avatarSrc: src } = assistantIdentity(
    assistant ?? defaultAssistant(),
  )
  return (
    <img
      key={src}
      src={src}
      alt={name}
      className="rounded-full object-cover flex-shrink-0 animate-avatar-pop"
      style={{ width: size, height: size }}
      draggable={false}
    />
  )
}

/* ─── Helpers ─── */
function getPropertiesByIds(ids: string[]): IProperty[] {
  return MOCK_PROPERTIES.filter((p) => ids.includes(p.id))
}

/* ─── Mini property card for chat ─── */
const ChatPropertyCard = ({ property }: { property: IProperty }) => (
  <div className="bg-white rounded-xl border border-[#e8e8e8] overflow-hidden flex gap-3 p-2">
    <img
      src={property.image}
      alt={property.title}
      className="w-20 h-20 rounded-lg object-cover flex-shrink-0"
    />
    <div className="flex flex-col justify-center min-w-0 flex-1">
      <p className="text-xs font-bold text-[#1a1a1a] font-manrope truncate">
        {property.title}
      </p>
      <p className="text-[10px] text-[#808080] font-manrope">
        {property.location}
      </p>
      <p className="text-xs font-bold text-[#298ee6] font-manrope mt-1">
        {/* "Breve Lançamento" (sem preço) → "Sob consulta" (Nathalia 17/08) */}
        {salePriceValue(property)}
      </p>
    </div>
  </div>
)

/* ─── Message bubble ─── */
const MessageBubble = ({
  message,
  assistant,
  onCloseChat,
}: {
  message: IChatMessage
  assistant: AssistantKey
  onCloseChat: () => void
}) => {
  const isUser = message.role === 'user'
  const properties = message.propertyIds
    ? getPropertiesByIds(message.propertyIds)
    : []

  return (
    <div className={`flex gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}>
      {!isUser && <LyaPanelAvatar size={32} assistant={assistant} />}
      <div
        className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} max-w-[80%]`}
      >
        <div
          className={`px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
            isUser
              ? 'bg-[#298ee6] text-white rounded-2xl rounded-br-md'
              : 'bg-[#f2f2f2] text-[#1a1a1a] rounded-2xl rounded-bl-md'
          }`}
        >
          {isUser
            ? message.content
            : renderAssistantText(message.content, onCloseChat)}
        </div>
        {properties.length > 0 && (
          <div className="flex flex-col gap-2 mt-2 w-full">
            {properties.map((p) => (
              <ChatPropertyCard key={p.id} property={p} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

/* ─── Typing indicator ─── */
const TypingIndicator = ({ assistant }: { assistant: AssistantKey }) => (
  <div className="flex gap-2 items-start">
    <LyaPanelAvatar size={32} assistant={assistant} />
    <div className="bg-[#f2f2f2] rounded-2xl rounded-bl-md px-4 py-3">
      <div className="flex gap-1">
        <span className="w-2 h-2 bg-[#808080] rounded-full animate-bounce [animation-delay:0ms]" />
        <span className="w-2 h-2 bg-[#808080] rounded-full animate-bounce [animation-delay:150ms]" />
        <span className="w-2 h-2 bg-[#808080] rounded-full animate-bounce [animation-delay:300ms]" />
      </div>
    </div>
  </div>
)

/* ─── Universais: sempre presentes junto com o chip contextual ─── */
const UNIVERSAL_SUGGESTIONS = ['Agendar uma visita', 'Encontrar outro imóvel']

/* ─── Main panel ─── */
interface LyaChatPanelProps {
  isOpen: boolean
  onClose: () => void
  initialQuery?: string
  /** Força um assistente. Omitido = o padrão do tenant. Muda nome + SDR. */
  assistant?: AssistantKey
  /** Sugestão contextual (mesma do card fechado) — vira o 1º chip, à frente
   *  dos 2 universais (Agendar uma visita / Encontrar outro imóvel). */
  contextSuggestion?: string
  /** Optional page context for AI (current page, filters, etc.) */
  chatContext?: {
    currentPage?: string
    activeFilters?: Record<string, string>
    propertyId?: string
  }
}

export const LyaChatPanel = ({
  isOpen,
  onClose,
  initialQuery,
  assistant,
  contextSuggestion,
  chatContext,
}: LyaChatPanelProps) => {
  // Sem prop explicita, cai no assistente PADRAO DO TENANT (May no Prontos).
  // Antes o default era 'gaby' fixo, e o /descobrir do Prontos nao passa a prop:
  // abria a Gaby E roteava o SDR pra ela -- nao era so o rotulo (Ygor, 21/08).
  const assistantKey = assistant ?? defaultAssistant()
  const { name: assistantName } = assistantIdentity(assistantKey)
  const { branding } = getTenantConfig()
  const { isLoggedIn } = usePropertyActions()
  const { userData } = useProfile()
  const {
    messages,
    isTyping,
    error,
    needsLogin: handoffNeedsLogin,
    sendMessage,
    reset,
  } = useLyaChat({
    context: chatContext,
    assistant: assistantKey,
    auth: {
      authenticated: isLoggedIn,
      name: userData.name || undefined,
      phone: userData.phone || undefined,
    },
  })
  const [inputValue, setInputValue] = useState('')

  // Login é exigido NO MOMENTO DA CONVERSÃO: quando a IA tenta acionar o corretor
  // e o SDR responde que falta telefone verificado (`needsLogin`).
  //
  // Antes o gatilho era contagem de mensagem (5 grátis). Isso perdia justamente o
  // melhor lead: quem decidia o empreendimento em 2-3 mensagens convertia ANTES do
  // limite, nunca era convidado a se identificar, e o handoff era descartado em
  // silêncio — a Gaby dizia "vou te encaminhar" e nada chegava no Sigavi
  // (caso Lidy/Pintassilgo, 10/ago/2026).
  const needsLogin = !isLoggedIn && handoffNeedsLogin
  const requestLogin = useCallback(() => {
    window.dispatchEvent(new CustomEvent('portal:open-login'))
  }, [])

  // Fecha o ciclo: logar não re-dispara o handoff sozinho — a IA só tentaria de
  // novo se o usuário digitasse mais alguma coisa, e o lead se perderia outra vez
  // (agora já identificado, o que seria pior). Assim que o login acontece com um
  // handoff pendente, reenviamos o pedido: aí a pipeline roda com telefone
  // verificado, o guard libera e o lead entra no Sigavi de verdade.
  const handoffResumed = useRef(false)
  useEffect(() => {
    if (!isLoggedIn || !handoffNeedsLogin || handoffResumed.current) return
    handoffResumed.current = true
    sendMessage(
      'Pronto, confirmei meu contato. Pode me encaminhar ao consultor?',
    )
  }, [isLoggedIn, handoffNeedsLogin, sendMessage])
  // Chips = ideia contextual + ideias de busca do tenant ("2 dormitórios em
  // Moema" no Prontos; conjunto de lançamentos no Abyara) + universais. Dedup
  // (o contextual pode repetir uma ideia).
  const suggestions = Array.from(
    new Set([
      ...(contextSuggestion ? [contextSuggestion] : []),
      ...chatIdeas().slice(0, 4),
      ...UNIVERSAL_SUGGESTIONS,
    ]),
  )
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const initialHandled = useRef(false)

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages, isTyping, scrollToBottom])

  useEffect(() => {
    if (isOpen && initialQuery && !initialHandled.current) {
      initialHandled.current = true
      sendMessage(initialQuery)
    }
  }, [isOpen, initialQuery, sendMessage])

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
      reset()
      setInputValue('')
      initialHandled.current = false
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [isOpen, reset])

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    if (isOpen) window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [isOpen, onClose])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = inputValue.trim()
    if (!trimmed || isTyping) return
    if (needsLogin) {
      requestLogin()
      return
    }
    sendMessage(trimmed)
    setInputValue('')
  }

  // Chips só enviam se não estiver travado no login.
  const handleSuggestion = (s: string) => {
    if (needsLogin) {
      requestLogin()
      return
    }
    sendMessage(s)
  }

  const hasMessages = messages.length > 0

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
      {/* Panel — full-screen no mobile (antes ficava pequeno); card centralizado no sm+ */}
      <div className="bg-white w-full h-full rounded-none mx-0 sm:max-w-[480px] sm:h-[85vh] sm:max-h-[700px] sm:mx-4 sm:rounded-3xl flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-[#e8e8e8] flex-shrink-0">
          <LyaPanelAvatar size={40} assistant={assistantKey} />
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h2 className="font-bold text-base text-[#1a1a1a] font-manrope">
                {assistantName}, sua assistente
              </h2>
            </div>
            {/* "IA <marca>" — a marca vinha ESCRITA "Abyara" aqui (com o navy dela
                fixo), então o chat de qualquer tenant se anunciava como IA da
                Abyara. Sai do branding. Some quando o assistente tem o nome da
                própria marca (portal Laik → evita "Laik, sua assistente / IA
                Laik"). Cor por style inline: Tailwind não aceita valor de runtime. */}
            {assistantName !== branding.name && (
              <div className="flex items-center gap-1 text-[10px] text-[#808080] font-manrope">
                <span>
                  IA{' '}
                  <span
                    className="font-semibold"
                    style={{ color: branding.primaryColor }}
                  >
                    {branding.name}
                  </span>
                </span>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 flex items-center justify-center rounded-full bg-[#f2f2f2] hover:bg-[#e5e5e5] transition-colors text-[#595959]"
            aria-label="Fechar"
          >
            <Dismiss24Regular className="w-5 h-5" />
          </button>
        </div>

        {/* Chat area */}
        <div className="flex-1 overflow-y-auto bg-[#fafbfc]">
          {!hasMessages ? (
            <div className="flex flex-col items-center justify-center h-full px-6 py-8">
              <LyaPanelAvatar size={64} assistant={assistantKey} />
              <h3 className="mt-4 text-xl font-bold text-[#1a1a1a] font-manrope">
                Olá! Sou a {assistantName} 👋
              </h3>
              <p className="mt-1 text-sm text-[#595959] font-manrope text-center">
                Posso encontrar imóveis, comparar opções e agendar sua visita.
                Como posso ajudar?
              </p>
              <div className="flex flex-wrap gap-2 mt-4 justify-center">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => handleSuggestion(s)}
                    className="px-3 py-2 bg-white border border-[#d8d8d8] rounded-full text-xs text-[#1a1a1a] font-manrope hover:bg-[#f2f2f2] transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4 px-4 py-4">
              {messages.map((msg) => (
                <MessageBubble
                  key={msg.id}
                  message={msg}
                  assistant={assistantKey}
                  onCloseChat={onClose}
                />
              ))}
              {isTyping && <TypingIndicator assistant={assistantKey} />}
              {error && (
                <div className="text-center text-xs text-red-500 font-manrope py-1">
                  {error}
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input — ou gate de login na hora de acionar o consultor */}
        <div className="flex flex-col gap-2 px-4 py-3 bg-white border-t border-[#e8e8e8] flex-shrink-0">
          {needsLogin ? (
            <div className="flex flex-col gap-2 py-1 text-center">
              <p className="text-sm text-[#595959] font-manrope">
                Pra um consultor falar com você sobre esse empreendimento,
                confirme seu contato rapidinho.
              </p>
              <button
                type="button"
                onClick={requestLogin}
                className="w-full py-3 rounded-2xl bg-[#298ee6] text-white font-manrope text-sm font-semibold hover:bg-[#2180d0] transition-colors"
              >
                Entrar / criar conta
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex items-center gap-3">
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Envie sua mensagem..."
                disabled={isTyping}
                className="flex-1 bg-[#f2f2f2] rounded-2xl px-4 py-3 border-none outline-none text-sm text-[#1a1a1a] placeholder-[#808080] font-manrope disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!inputValue.trim() || isTyping}
                className="w-10 h-10 rounded-full bg-[#298ee6] text-white flex items-center justify-center hover:bg-[#2180d0] transition-colors disabled:opacity-40 flex-shrink-0"
              >
                <Send24Regular className="w-5 h-5" />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
