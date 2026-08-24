'use client'

import { defaultAssistantIdentity } from '@/presentation/config/assistant'
import { Send24Regular, Sparkle20Regular } from '@fluentui/react-icons'
import { useState } from 'react'

interface ChatInputProps {
  onSend: (message: string) => void
  disabled?: boolean
}

export const ChatInput = ({ onSend, disabled = false }: ChatInputProps) => {
  const [value, setValue] = useState('')
  const { name: assistantName } = defaultAssistantIdentity()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = value.trim()
    if (!trimmed || disabled) return
    onSend(trimmed)
    setValue('')
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit(e)
    }
  }

  return (
    <div className="flex flex-col gap-2 px-4 py-3 bg-white border-t border-[#d8d8d8]">
      <form onSubmit={handleSubmit} className="flex items-center gap-3">
        <input
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={`Pergunte algo para ${assistantName}...`}
          disabled={disabled}
          className="flex-1 bg-[#f2f2f2] rounded-2xl px-4 py-3 border-none outline-none text-sm text-[#1a1a1a] placeholder-[#808080] font-[Manrope] disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={!value.trim() || disabled}
          className="w-10 h-10 rounded-full bg-[#298ee6] text-white flex items-center justify-center hover:bg-[#2180d0] transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex-shrink-0"
        >
          <Send24Regular className="w-5 h-5" />
        </button>
      </form>
      <div className="flex items-center justify-center gap-1 text-[10px] text-[#808080]">
        <Sparkle20Regular className="w-3 h-3" />
        <span>Powered by Gemini</span>
      </div>
    </div>
  )
}
