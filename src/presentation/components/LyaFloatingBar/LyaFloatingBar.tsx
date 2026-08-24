'use client'

import type { AssistantKey } from '@/domain/models/chat'
import {
  assistantIdentity,
  defaultAssistant,
  isAssistantKey,
} from '@/presentation/config/assistant'
import { chatIdeas } from '@/presentation/config/chatIdeas'
import { useTheme } from '@/presentation/contexts/ThemeContext'
import {
  type ChatSuggestionContext,
  buildChatSuggestion,
} from '@/presentation/utils/chatSuggestion'
import { Send20Regular } from '@fluentui/react-icons'
import { useEffect, useRef, useState } from 'react'
import { LyaChatPanel } from '../LyaChatPanel'

// Avatar da assistente. `key` no src faz o <img> remontar quando troca de
// assistente — e o pop (animate-avatar-pop) roda de novo.
const LyaAvatar = ({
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

// Assistente base = o padrão do tenant ativo (ver tenant.ts): Lya no portal
// Laik, Gaby no Abyara/lançamentos, May no Prontos. A troca dinâmica (prop
// forcedAssistant, evento assistant-change) continua por cima deste padrão.
function detectAssistant(): AssistantKey {
  return defaultAssistant()
}

/**
 * Texto INICIAL da sugestão. Sem contexto de página (home, favoritos… →
 * suggestionContext ausente ou 'default') mostra a 1ª ideia de busca do tenant
 * (índice 0, estável, sem mismatch de hidratação) — a rotação roda no cliente
 * (efeito abaixo). Com contexto específico (bairro, imóvel…) usa a frase
 * contextual de sempre.
 */
function suggestionText(ctx: ChatSuggestionContext | undefined): string {
  if (!ctx || ctx.type === 'default') return chatIdeas()[0]
  return buildChatSuggestion(ctx)
}

interface LyaFloatingBarProps {
  /** Força o assistente (ex.: página de imóvel PRONTO → 'may'). Sem isso,
   *  usa o padrão do tenant. */
  assistant?: AssistantKey
  /** Contexto de navegação (bairro filtrado, imóvel aberto, etc.) — vira a
   *  sugestão exibida no card fechado e o chip contextual ao abrir o chat.
   *  Mudanças de contexto após o mount (ex.: troca de filtro) esperam ~2s
   *  (debounce) antes de atualizar; a sugestão inicial aplica na hora. */
  suggestionContext?: ChatSuggestionContext
}

export const LyaFloatingBar = ({
  assistant: forcedAssistant,
  suggestionContext,
}: LyaFloatingBarProps = {}) => {
  const { isDark } = useTheme()
  const [query, setQuery] = useState('')
  const [isChatOpen, setIsChatOpen] = useState(false)
  const [initialQuery, setInitialQuery] = useState<string | undefined>()
  const [suggestion, setSuggestion] = useState(() =>
    suggestionText(suggestionContext),
  )
  const [assistant, setAssistant] = useState<AssistantKey>(
    forcedAssistant ?? detectAssistant(),
  )
  // Última aba Prontos/Lançamentos clicada na página (evento `assistant-change`).
  // Prioridade: prop (página do imóvel) > aba clicada > URL (?category=prontos).
  const eventAssistant = useRef<AssistantKey | null>(null)
  const resolveAssistant = () =>
    forcedAssistant ?? eventAssistant.current ?? detectAssistant()
  const assistantName = assistantIdentity(assistant).name

  useEffect(() => {
    setAssistant(resolveAssistant())
    const handler = (e: Event) => {
      const a = (e as CustomEvent<unknown>).detail
      if (!isAssistantKey(a)) return
      eventAssistant.current = a
      setAssistant(forcedAssistant ?? a)
    }
    window.addEventListener('assistant-change', handler as EventListener)
    return () =>
      window.removeEventListener('assistant-change', handler as EventListener)
  }, [forcedAssistant])

  // Sugestão do balão:
  //  - contexto 'default' (home etc.) → ROTACIONA as ideias de busca do tenant
  //    a cada 3.5s (ex.: "2 dormitórios em Moema" → "Cobertura no Brooklin"…);
  //  - contexto específico (bairro/imóvel) → frase contextual, com leve atraso.
  useEffect(() => {
    // Sem contexto de página (home, favoritos…) → ROTACIONA as ideias do tenant
    // a cada 3.5s. Com contexto específico (bairro/imóvel) → frase contextual.
    const pageSpecific =
      suggestionContext && suggestionContext.type !== 'default'
    if (!pageSpecific) {
      const ideas = chatIdeas()
      let i = 0
      setSuggestion(ideas[0])
      const rot = setInterval(() => {
        i = (i + 1) % ideas.length
        setSuggestion(ideas[i])
      }, 3500)
      return () => clearInterval(rot)
    }
    const t = setTimeout(
      () => setSuggestion(buildChatSuggestion(suggestionContext)),
      800,
    )
    return () => clearTimeout(t)
  }, [JSON.stringify(suggestionContext)])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = query.trim()
    setInitialQuery(trimmed || undefined)
    setAssistant(resolveAssistant())
    setIsChatOpen(true)
    setQuery('')
  }

  const openChat = () => {
    setInitialQuery(undefined)
    setAssistant(resolveAssistant())
    setIsChatOpen(true)
  }

  return (
    <>
      {/* ── DESKTOP: barra completa ── */}
      <div className="hidden sm:block fixed bottom-6 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-32px)] max-w-[680px]">
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-3.5 rounded-full py-3 pl-3 pr-4"
          style={{
            background: isDark
              ? 'linear-gradient(90deg, rgba(22,28,36,0.97) 0%, rgba(22,28,36,0.97) 100%)'
              : 'linear-gradient(90deg, rgba(255,255,255,0.97) 0%, rgba(255,255,255,0.97) 100%)',
            boxShadow: isDark
              ? '0px 0px 1px 0px rgba(255,255,255,0.08), 0px 4px 24px 0px rgba(0,0,0,0.36)'
              : '0px 0px 1px 0px rgba(26,26,26,0.1), 0px 4px 24px 0px rgba(26,26,26,0.12)',
          }}
        >
          <button
            type="button"
            className="cursor-pointer"
            onClick={openChat}
            aria-label={`Abrir chat da ${assistantName}`}
          >
            <LyaAvatar size={54} assistant={assistant} />
          </button>

          <button
            type="button"
            className="flex-1 min-w-0 flex flex-col justify-center cursor-text text-left"
            onClick={openChat}
          >
            <span className="text-sm font-semibold text-[#1a1a1a] font-manrope leading-tight">
              {assistantName}, sua assistente
            </span>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={suggestion}
              className="w-full bg-transparent text-base text-[#1a1a1a] font-manrope placeholder-[#808080] outline-none leading-tight"
            />
          </button>

          <button
            type="submit"
            className="flex-shrink-0 w-12 h-12 rounded-full bg-[#298ee6] text-white flex items-center justify-center hover:bg-[#2180d0] transition-colors"
            aria-label="Enviar"
          >
            <Send20Regular className="w-5 h-5" />
          </button>
        </form>
      </div>

      {/* ── MOBILE: barra full-width (antes era um balão minúsculo — pedido Abyara).
          Toque abre o painel; mostra avatar + nome + a sugestão contextual. ── */}
      <button
        type="button"
        onClick={openChat}
        className="sm:hidden fixed bottom-4 inset-x-3 z-30 flex items-center gap-3 rounded-full bg-white pl-2 pr-2 py-2 text-left"
        style={{
          backgroundColor: isDark ? 'rgba(22,28,36,0.97)' : undefined,
          boxShadow: isDark
            ? '0px 0px 1px 0px rgba(255,255,255,0.08), 0px 4px 20px 0px rgba(0,0,0,0.36)'
            : '0px 0px 1px 0px rgba(26,26,26,0.12), 0px 4px 20px 0px rgba(26,26,26,0.18)',
        }}
        aria-label={`Conversar com a ${assistantName}`}
      >
        <LyaAvatar size={44} assistant={assistant} />
        <span className="flex-1 min-w-0 flex flex-col justify-center">
          <span className="text-sm font-semibold text-[#1a1a1a] font-manrope leading-tight">
            {assistantName}, sua assistente
          </span>
          <span className="text-xs text-[#808080] font-manrope leading-tight truncate">
            {suggestion}
          </span>
        </span>
        <span className="flex-shrink-0 w-11 h-11 rounded-full bg-[#298ee6] text-white flex items-center justify-center">
          <Send20Regular className="w-5 h-5" />
        </span>
      </button>

      {/* Chat Panel overlay */}
      <LyaChatPanel
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        initialQuery={initialQuery}
        assistant={assistant}
        contextSuggestion={suggestion}
      />
    </>
  )
}
