'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { Dismiss24Regular } from '@fluentui/react-icons'

interface AvatarEditModalProps {
  isOpen: boolean
  currentAvatar: string
  onClose: () => void
  onSave: (dataUrl: string) => void
}

/**
 * Avatar edit modal with:
 * - Current photo displayed large
 * - File picker for PNG/JPEG
 * - Circular crop (drag + zoom) like LinkedIn
 * - Save applies the cropped image
 */
export function AvatarEditModal({ isOpen, currentAvatar, onClose, onSave }: AvatarEditModalProps) {
  const overlayRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Image state
  const [imageSrc, setImageSrc] = useState<string | null>(null)
  const [imageEl, setImageEl] = useState<HTMLImageElement | null>(null)

  // Crop state
  const [scale, setScale] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [dragging, setDragging] = useState(false)
  const dragStart = useRef({ x: 0, y: 0 })
  const offsetStart = useRef({ x: 0, y: 0 })

  const CROP_SIZE = 280 // circular crop diameter

  // Reset when opened
  useEffect(() => {
    if (isOpen) {
      setImageSrc(null)
      setImageEl(null)
      setScale(1)
      setOffset({ x: 0, y: 0 })
    }
  }, [isOpen])

  // Body scroll lock
  useEffect(() => {
    if (isOpen) document.body.style.overflow = 'hidden'
    else document.body.style.overflow = ''
    return () => { document.body.style.overflow = '' }
  }, [isOpen])

  // Escape key
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    if (isOpen) window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [isOpen, onClose])

  // Load image when file is selected
  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validate type
    if (!['image/png', 'image/jpeg', 'image/jpg'].includes(file.type)) {
      return
    }

    const reader = new FileReader()
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string
      setImageSrc(dataUrl)

      const img = new Image()
      img.onload = () => {
        setImageEl(img)
        // Auto-fit: scale so smallest dimension fills the crop circle
        const minDim = Math.min(img.width, img.height)
        const autoScale = CROP_SIZE / minDim
        setScale(autoScale)
        setOffset({ x: 0, y: 0 })
      }
      img.src = dataUrl
    }
    reader.readAsDataURL(file)
  }, [])

  // Drag to pan
  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    if (!imageEl) return
    setDragging(true)
    dragStart.current = { x: e.clientX, y: e.clientY }
    offsetStart.current = { ...offset }
    ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
  }, [imageEl, offset])

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!dragging) return
    const dx = e.clientX - dragStart.current.x
    const dy = e.clientY - dragStart.current.y
    setOffset({
      x: offsetStart.current.x + dx,
      y: offsetStart.current.y + dy,
    })
  }, [dragging])

  const handlePointerUp = useCallback(() => {
    setDragging(false)
  }, [])

  // Zoom slider
  const handleZoom = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setScale(parseFloat(e.target.value))
  }, [])

  // Save: render cropped image to canvas
  const handleSave = useCallback(() => {
    if (!imageEl) return

    const canvas = canvasRef.current
    if (!canvas) return

    const outputSize = 400 // output image size
    canvas.width = outputSize
    canvas.height = outputSize
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Create circular clip
    ctx.beginPath()
    ctx.arc(outputSize / 2, outputSize / 2, outputSize / 2, 0, Math.PI * 2)
    ctx.closePath()
    ctx.clip()

    // Calculate draw params
    const drawW = imageEl.width * scale * (outputSize / CROP_SIZE)
    const drawH = imageEl.height * scale * (outputSize / CROP_SIZE)
    const drawX = (outputSize - drawW) / 2 + offset.x * (outputSize / CROP_SIZE)
    const drawY = (outputSize - drawH) / 2 + offset.y * (outputSize / CROP_SIZE)

    ctx.drawImage(imageEl, drawX, drawY, drawW, drawH)

    const dataUrl = canvas.toDataURL('image/png')
    onSave(dataUrl)
    onClose()
  }, [imageEl, scale, offset, onSave, onClose])

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === overlayRef.current) onClose()
  }

  if (!isOpen) return null

  const hasNewImage = !!imageEl

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center"
      onClick={handleOverlayClick}
    >
      <div className="bg-white rounded-3xl max-w-[520px] w-full mx-4 relative flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 pb-0">
          <h2 className="font-manrope text-xl font-bold text-[#1a1a1a]">Alterar foto</h2>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-[#f2f2f2] transition-colors text-[#595959]"
          >
            <Dismiss24Regular className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex flex-col items-center px-6 py-8 gap-6">
          {/* Preview area */}
          <div
            className="relative flex items-center justify-center overflow-hidden"
            style={{ width: CROP_SIZE, height: CROP_SIZE }}
          >
            {/* Dark overlay with circular cutout */}
            <div
              className="absolute inset-0 z-10 pointer-events-none"
              style={{
                background: `radial-gradient(circle ${CROP_SIZE / 2}px at center, transparent ${CROP_SIZE / 2 - 1}px, rgba(0,0,0,0.5) ${CROP_SIZE / 2}px)`,
              }}
            />

            {/* Circular border */}
            <div
              className="absolute inset-0 z-20 pointer-events-none rounded-full border-2 border-white/80"
              style={{ width: CROP_SIZE, height: CROP_SIZE }}
            />

            {/* Image or current avatar */}
            {hasNewImage ? (
              <div
                className="absolute inset-0 cursor-grab active:cursor-grabbing z-0"
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                style={{ touchAction: 'none' }}
              >
                <img
                  src={imageSrc!}
                  alt="Preview"
                  className="absolute select-none"
                  draggable={false}
                  style={{
                    width: imageEl!.width * scale,
                    height: imageEl!.height * scale,
                    left: `calc(50% - ${(imageEl!.width * scale) / 2}px + ${offset.x}px)`,
                    top: `calc(50% - ${(imageEl!.height * scale) / 2}px + ${offset.y}px)`,
                  }}
                />
              </div>
            ) : (
              <div className="w-full h-full rounded-full overflow-hidden bg-[#f0f7ff]">
                <img
                  src={currentAvatar}
                  alt="Avatar atual"
                  className="w-full h-full object-cover"
                />
              </div>
            )}
          </div>

          {/* Zoom slider — only when image selected */}
          {hasNewImage && (
            <div className="flex items-center gap-3 w-full max-w-[280px]">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="flex-shrink-0 text-[#808080]">
                <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
                <path d="M5 8h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <input
                type="range"
                min={0.1}
                max={3}
                step={0.01}
                value={scale}
                onChange={handleZoom}
                className="flex-1 h-1 bg-[#e8e8e8] rounded-full appearance-none cursor-pointer accent-[#298ee6]"
              />
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="flex-shrink-0 text-[#808080]">
                <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
                <path d="M8 5v6M5 8h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </div>
          )}

          {/* File input (hidden) */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/jpg"
            className="hidden"
            onChange={handleFileChange}
          />

          {/* Action buttons */}
          <div className="flex items-center gap-3 w-full">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={`flex-1 py-3 rounded-xl font-manrope text-sm font-semibold transition-colors ${
                hasNewImage
                  ? 'border border-[#d8d8d8] text-[#595959] hover:bg-[#f2f2f2]'
                  : 'bg-[#298ee6] text-white hover:bg-[#2180d0]'
              }`}
            >
              {hasNewImage ? 'Trocar foto' : 'Escolher foto'}
            </button>

            {hasNewImage && (
              <button
                type="button"
                onClick={handleSave}
                className="flex-1 py-3 rounded-xl bg-[#298ee6] text-white font-manrope text-sm font-semibold hover:bg-[#2180d0] transition-colors"
              >
                Salvar foto
              </button>
            )}
          </div>

          {/* Format note */}
          <p className="font-manrope text-xs text-[#808080]">
            Formatos aceitos: PNG, JPEG
          </p>
        </div>

        {/* Hidden canvas for cropping */}
        <canvas ref={canvasRef} className="hidden" />
      </div>
    </div>
  )
}
