'use client'

import type { IProperty } from '@/domain/models'
import { Dismiss20Regular } from '@fluentui/react-icons'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { toast } from 'react-toastify'

interface ShareMenuProps {
  open: boolean
  onClose: () => void
  property: IProperty
}

/**
 * Menu de compartilhamento com o layout do site (em vez do share sheet nativo do
 * SO). Copiar link, WhatsApp e e-mail. A URL é lida na hora de abrir (client).
 */
export const ShareMenu = ({ open, onClose, property }: ShareMenuProps) => {
  const [mounted, setMounted] = useState(false)
  const [url, setUrl] = useState('')

  useEffect(() => setMounted(true), [])
  useEffect(() => {
    if (open && typeof window !== 'undefined') setUrl(window.location.href)
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open || !mounted) return null

  const shareText = `${property.title} — ${property.neighborhood}, ${property.city}`
  const waHref = `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${url}`)}`
  const mailHref = `mailto:?subject=${encodeURIComponent(property.title)}&body=${encodeURIComponent(`${shareText}\n${url}`)}`

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url)
      toast.success('Link copiado!')
      onClose()
    } catch {
      toast.error('Não foi possível copiar o link.')
    }
  }

  const Item = ({
    onClick,
    href,
    icon,
    label,
  }: {
    onClick?: () => void
    href?: string
    icon: React.ReactNode
    label: string
  }) => {
    const cls =
      'flex items-center gap-3 w-full px-4 py-3 rounded-xl border border-[#e8e8e8] hover:border-[#298ee6] hover:bg-[#f7fafd] transition-colors text-left font-manrope text-sm font-semibold text-[#1a1a1a] no-underline'
    const content = (
      <>
        <span className="flex items-center justify-center w-9 h-9 rounded-full bg-[#f2f2f2] flex-shrink-0">
          {icon}
        </span>
        {label}
      </>
    )
    return href ? (
      <a href={href} target="_blank" rel="noopener noreferrer" onClick={onClose} className={cls}>
        {content}
      </a>
    ) : (
      <button type="button" onClick={onClick} className={cls}>
        {content}
      </button>
    )
  }

  return createPortal(
    <div className="fixed inset-0 z-[9998] flex items-end sm:items-center justify-center">
      {/* Overlay */}
      <button
        type="button"
        aria-label="Fechar"
        onClick={onClose}
        className="absolute inset-0 bg-black/40"
      />

      {/* Card */}
      <div className="relative z-10 w-full sm:w-[420px] bg-white rounded-t-3xl sm:rounded-2xl p-6 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-manrope text-lg font-bold text-[#1a1a1a]">
            Compartilhar
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#f2f2f2] flex items-center justify-center text-[#595959] hover:bg-[#e8e8e8] transition-colors"
          >
            <Dismiss20Regular />
          </button>
        </div>

        <div className="flex flex-col gap-3">
          <Item
            onClick={copyLink}
            label="Copiar link"
            icon={
              <svg className="text-[#1a1a1a]" width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path
                  d="M9 15l6-6M10.5 6.5l1-1a4 4 0 015.66 5.66l-2 2M13.5 17.5l-1 1a4 4 0 01-5.66-5.66l2-2"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
            }
          />
          <Item
            href={waHref}
            label="WhatsApp"
            icon={
              <svg className="text-[#1a1a1a]" width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 2C6.5 2 2 6.5 2 12c0 1.9.5 3.7 1.4 5.2L2 22l4.9-1.3A10 10 0 1012 2zm0 18a8 8 0 01-4.1-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1112 20z"
                  fill="#25D366"
                />
              </svg>
            }
          />
          <Item
            href={mailHref}
            label="E-mail"
            icon={
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path
                  d="M4 6h16v12H4V6zm0 0l8 6 8-6"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            }
          />
        </div>
      </div>
    </div>,
    document.body,
  )
}
