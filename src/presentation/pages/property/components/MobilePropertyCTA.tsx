'use client'

import type { IProperty } from '@/domain/models'
import type { AssistantKey } from '@/domain/models/chat'
import { isAbcLocation } from '@/infra/converters/AbyaraPropertyConverter'
import { LyaChatPanel } from '@/presentation/components/LyaChatPanel'
import { PropertyHoverActions } from '@/presentation/components/PropertyHoverActions'
import {
  assistantIdentity,
  defaultAssistant,
} from '@/presentation/config/assistant'
import {
  type ChatSuggestionContext,
  buildChatSuggestion,
} from '@/presentation/utils/chatSuggestion'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AgentContactCard } from './AgentContactCard'
import { ScheduleVisitCard } from './ScheduleVisitCard'

type Sheet = 'schedule' | 'contact' | null

/* ── Lya Avatar (same as LyaFloatingBar) ── */
const LyaAvatar = ({ size = 48, assistant }: LyaAvatarProps) => {
  const { name, avatarSrc } = assistantIdentity(assistant ?? defaultAssistant())
  return (
    <img
      src={avatarSrc}
      alt={name}
      className="rounded-full object-cover flex-shrink-0"
      style={{ width: size, height: size }}
      draggable={false}
    />
  )
}

interface LyaAvatarProps {
  size?: number
  assistant?: AssistantKey
}

interface MobilePropertyCTAProps {
  property: IProperty
  propertyCode?: string
  /** Força um assistente. Omitido = o padrão do tenant (May no Prontos). */
  assistant?: AssistantKey
  /** Sugestão contextual (mesma da barra desktop) — vira o chip do chat. */
  suggestionContext?: ChatSuggestionContext
}

export const MobilePropertyCTA = ({
  property,
  propertyCode,
  assistant,
  suggestionContext,
}: MobilePropertyCTAProps) => {
  // A /projeto monta este componente SEM a prop: sem o fallback do tenant, o
  // chat do mobile abria a Gaby no Prontos (mesma raiz do bug do /descobrir).
  const assistantKey = assistant ?? defaultAssistant()
  const [activeSheet, setActiveSheet] = useState<Sheet>(null)
  const [mounted, setMounted] = useState(false)
  const [isChatOpen, setIsChatOpen] = useState(false)
  const pathname = usePathname()

  useEffect(() => {
    setMounted(true)
  }, [])

  /* Close sheet and clear overflow whenever the route changes */
  useEffect(() => {
    setActiveSheet(null)
    document.body.style.overflow = ''
  }, [pathname])

  /* Lock body scroll while a sheet is open */
  useEffect(() => {
    if (activeSheet) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [activeSheet])

  const close = () => setActiveSheet(null)

  const sheetPortal =
    mounted && activeSheet !== null
      ? createPortal(
          <>
            {/* Backdrop */}
            <div
              className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
              onClick={close}
            />

            {/* Bottom sheet panel */}
            <div
              className="fixed bottom-0 inset-x-0 z-50 bg-white rounded-t-3xl shadow-2xl flex flex-col"
              style={{ maxHeight: '92dvh' }}
            >
              {/* Drag handle pill */}
              <div className="flex justify-center pt-3 pb-0 flex-shrink-0">
                <div className="w-10 h-1 rounded-full bg-[#d8d8d8]" />
              </div>

              {/* Scrollable content */}
              <div className="overflow-y-auto flex-1 px-4 pt-2 pb-8">
                {activeSheet === 'schedule' && (
                  <ScheduleVisitCard
                    onClose={close}
                    propertyCode={propertyCode}
                  />
                )}
                {activeSheet === 'contact' && (
                  <AgentContactCard
                    onClose={close}
                    product={property.title}
                    isAbc={isAbcLocation(property)}
                  />
                )}
              </div>
            </div>
          </>,
          document.body,
        )
      : null

  return (
    <>
      {/* Fixed bottom area — mobile only (hidden on lg+) */}
      <div
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 flex flex-col"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        {/* Lya + Property actions bar — centered */}
        <div className="flex items-center justify-center gap-3 px-4 pb-2 pt-4">
          {/* Lya avatar — opens chat */}
          <button
            type="button"
            onClick={() => setIsChatOpen(true)}
            className="flex-shrink-0"
          >
            <LyaAvatar size={48} assistant={assistantKey} />
          </button>

          {/* Property action icons — same component used across the portal */}
          <PropertyHoverActions property={property} />
        </div>

        {/* CTA buttons */}
        <div className="bg-white border-t border-[#f2f2f2] flex gap-3 px-4 py-3">
          <button
            type="button"
            onClick={() => setActiveSheet('schedule')}
            className="flex-1 bg-[#298ee6] text-white font-manrope font-bold text-sm py-3.5 rounded-full hover:bg-[#1f7ad4] active:bg-[#1a6bbf] transition-colors"
          >
            Agendar visita
          </button>
          <button
            type="button"
            onClick={() => setActiveSheet('contact')}
            className="flex-1 border border-[#298ee6] text-[#298ee6] font-manrope font-bold text-sm py-3.5 rounded-full hover:bg-[#f0f7ff] active:bg-[#e0efff] transition-colors"
          >
            Entre em contato
          </button>
        </div>
      </div>

      {/* Bottom sheet portal */}
      {sheetPortal}

      {/* Lya Chat Panel */}
      <LyaChatPanel
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        assistant={assistantKey}
        contextSuggestion={
          suggestionContext ? buildChatSuggestion(suggestionContext) : undefined
        }
      />
    </>
  )
}
