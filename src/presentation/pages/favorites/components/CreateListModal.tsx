'use client'

import { useEffect, useState } from 'react'
import { Dismiss24Regular } from '@fluentui/react-icons'

interface CreateListModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (name: string) => void
  /** Optional heading override (e.g. "Editar nome da lista") */
  title?: string
  /** Optional pre-filled value (used when renaming an existing list) */
  initialName?: string
}

export function CreateListModal({
  isOpen,
  onClose,
  onSave,
  title = 'Lista de favoritos',
  initialName = '',
}: CreateListModalProps) {
  const [name, setName] = useState(initialName)
  const MAX_CHARS = 50

  // Sync the input whenever the modal (re)opens
  useEffect(() => {
    if (isOpen) setName(initialName)
  }, [isOpen, initialName])

  if (!isOpen) return null

  const handleSave = () => {
    const trimmed = name.trim()
    if (!trimmed) return
    onSave(trimmed)
    setName('')
  }

  return (
    <div className="fixed inset-0 z-[60]" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40" />
      <div
        className="absolute inset-0 flex items-center justify-center p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-white rounded-2xl w-full max-w-[480px] p-8 shadow-2xl relative">
          {/* Close */}
          <button
            type="button"
            onClick={onClose}
            className="absolute top-5 right-5 text-[#808080] hover:text-[#1a1a1a] transition-colors"
          >
            <Dismiss24Regular className="size-6" />
          </button>

          {/* Title */}
          <h2 className="font-manrope font-bold text-xl leading-7 tracking-[-0.6px] text-[#1a1a1a] mb-6">
            {title}
          </h2>

          {/* Name input */}
          <div className="border border-[#e8e8e8] rounded-xl px-4 py-3 mb-1 focus-within:border-[#298ee6] transition-colors">
            <label className="block font-manrope text-[10px] text-[#808080] mb-0.5">
              Nome da lista
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                if (e.target.value.length <= MAX_CHARS) setName(e.target.value)
              }}
              placeholder="Casas na praia"
              className="w-full font-manrope text-sm text-[#1a1a1a] bg-transparent outline-none placeholder:text-[#b0b0b0]"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSave()
              }}
            />
          </div>
          <p className="font-manrope text-[10px] text-[#b0b0b0] mb-8">
            Máximo de {MAX_CHARS} caracteres
          </p>

          {/* Actions */}
          <div className="flex items-center justify-end gap-4">
            <button
              type="button"
              onClick={onClose}
              className="font-manrope text-sm font-semibold text-[#298ee6] hover:opacity-80 transition-opacity"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={!name.trim()}
              className="px-8 py-3 rounded-xl bg-[#298ee6] text-white font-manrope text-sm font-semibold hover:bg-[#2180d0] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Salvar
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
