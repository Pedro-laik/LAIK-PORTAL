'use client'

import { useEffect, useRef } from 'react'
import { Dismiss24Regular } from '@fluentui/react-icons'

interface DeleteVisitModalProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
}

export const DeleteVisitModal = ({
  isOpen,
  onClose,
  onConfirm,
}: DeleteVisitModalProps) => {
  const overlayRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => { document.body.style.overflow = '' }
  }, [isOpen])

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    if (isOpen) window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [isOpen, onClose])

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === overlayRef.current) onClose()
  }

  if (!isOpen) return null

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center px-4"
      onClick={handleOverlayClick}
    >
      <div className="bg-white rounded-3xl max-w-[480px] w-full p-8 relative">
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 w-9 h-9 flex items-center justify-center rounded-full bg-[#f2f2f2] hover:bg-[#e5e5e5] transition-colors text-[#595959]"
          aria-label="Fechar"
        >
          <Dismiss24Regular className="w-5 h-5" />
        </button>

        {/* Title */}
        <h2 className="font-manrope font-bold text-xl text-[#1a1a1a] mb-4">
          Excluir visita
        </h2>

        {/* Description */}
        <p className="font-manrope text-sm text-[#808080] leading-5 mb-8">
          Ao continuar, este histórico de visitas será excluído e não poderá ser recuperado.
        </p>

        {/* Actions */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="font-manrope text-sm font-semibold text-[#298ee6] hover:text-[#2180d0] transition-colors"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-6 py-3 rounded-full border border-[#e8e8e8] font-manrope text-sm font-semibold text-[#1a1a1a] hover:bg-[#f2f2f2] transition-colors"
          >
            Excluir
          </button>
        </div>
      </div>
    </div>
  )
}
