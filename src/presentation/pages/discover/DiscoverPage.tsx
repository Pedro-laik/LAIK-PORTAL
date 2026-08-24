'use client'

import { LyaChatPanel } from '@/presentation/components/LyaChatPanel'
import { Navbar } from '@/presentation/components/Navbar'
import { PropertyImage } from '@/presentation/components/PropertyImage'
import { defaultAssistantIdentity } from '@/presentation/config/assistant'
import {
  AreaIcon,
  BathroomIcon,
  BedroomIcon,
  ParkingIcon,
} from '@/presentation/components/icons/PropertyIcons'
import { useTheme } from '@/presentation/contexts/ThemeContext'
import { useFavorites } from '@/presentation/contexts/FavoritesContext'
import { usePropertyActions } from '@/presentation/contexts/PropertyActionsContext'
import { usePropertySearch } from '@/presentation/hooks/usePropertySearch'
import { SearchFilterDrawer } from '@/presentation/pages/search/components'
import {
  RENT_LABEL,
  SALE_LABEL,
  hasRent,
  rentPriceValue,
  salePriceValue,
} from '@/presentation/utils/priceLabel'
import {
  areaRange,
  bedroomsRange,
  parkingRange,
} from '@/presentation/utils/propertyRange'
import { Dismiss20Regular, Options20Regular } from '@fluentui/react-icons'
import { useCallback, useEffect, useRef, useState } from 'react'

/* ─── Action Icons (same as PropertyHoverActions) ─── */
const DismissIcon = ({ filled }: { filled?: boolean }) => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 18 18"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M3.3 3.41l.053-.06a.563.563 0 0 1 .735-.053l.06.053L9 8.205l4.852-4.853a.563.563 0 0 1 .795.795L9.795 9l4.852 4.852a.563.563 0 0 1 .053.735l-.053.06a.563.563 0 0 1-.735.053l-.06-.053L9 9.795l-4.852 4.852a.563.563 0 0 1-.795-.795L8.205 9 3.353 4.148a.563.563 0 0 1-.053-.735z"
      fill={filled ? '#ffffff' : 'currentColor'}
    />
  </svg>
)

const PinPlusIcon = ({ filled }: { filled?: boolean }) => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M12 2a7.5 7.5 0 0 1 7.5 7.5c0 2.568-1.263 4.862-3.137 7.069a25.2 25.2 0 0 1-3.476 3.39l-.387.31-.5.371-.5-.37-.387-.311a25.2 25.2 0 0 1-3.476-3.39C5.763 14.363 4.5 12.069 4.5 9.5A7.5 7.5 0 0 1 12 2z"
      fill={filled ? '#298ee6' : 'currentColor'}
    />
    <line
      x1="12"
      y1="6.5"
      x2="12"
      y2="12.5"
      stroke="white"
      strokeWidth={filled ? 2 : 1.8}
      strokeLinecap="round"
    />
    <line
      x1="9"
      y1="9.5"
      x2="15"
      y2="9.5"
      stroke="white"
      strokeWidth={filled ? 2 : 1.8}
      strokeLinecap="round"
    />
  </svg>
)

const HeartIcon = ({ filled }: { filled?: boolean }) => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M12.82 5.58L12 6.4l-.82-.82a5.375 5.375 0 0 0-7.606 0 5.375 5.375 0 0 0 0 7.606L12 21.58l8.426-8.394a5.375 5.375 0 0 0 0-7.606 5.375 5.375 0 0 0-7.606 0z"
      fill={filled ? '#f06292' : 'currentColor'}
    />
  </svg>
)

/* ─── Large icons for center animation ─── */
const LargeDismissIcon = () => (
  <svg width="64" height="64" viewBox="0 0 18 18" fill="none">
    <path
      d="M3.3 3.41l.053-.06a.563.563 0 0 1 .735-.053l.06.053L9 8.205l4.852-4.853a.563.563 0 0 1 .795.795L9.795 9l4.852 4.852a.563.563 0 0 1 .053.735l-.053.06a.563.563 0 0 1-.735.053l-.06-.053L9 9.795l-4.852 4.852a.563.563 0 0 1-.795-.795L8.205 9 3.353 4.148a.563.563 0 0 1-.053-.735z"
      fill="#ffffff"
    />
  </svg>
)

const LargeHeartIcon = () => (
  <svg width="64" height="64" viewBox="0 0 24 24" fill="none">
    <path
      d="M12.82 5.58L12 6.4l-.82-.82a5.375 5.375 0 0 0-7.606 0 5.375 5.375 0 0 0 0 7.606L12 21.58l8.426-8.394a5.375 5.375 0 0 0 0-7.606 5.375 5.375 0 0 0-7.606 0z"
      fill="#ffffff"
    />
  </svg>
)

const LargePinIcon = () => (
  <svg width="64" height="64" viewBox="0 0 24 24" fill="none">
    <path
      d="M12 2a7.5 7.5 0 0 1 7.5 7.5c0 2.568-1.263 4.862-3.137 7.069a25.2 25.2 0 0 1-3.476 3.39l-.387.31-.5.371-.5-.37-.387-.311a25.2 25.2 0 0 1-3.476-3.39C5.763 14.363 4.5 12.069 4.5 9.5A7.5 7.5 0 0 1 12 2z"
      fill="#ffffff"
    />
    <line
      x1="12"
      y1="6.5"
      x2="12"
      y2="12.5"
      stroke="#298ee6"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <line
      x1="9"
      y1="9.5"
      x2="15"
      y2="9.5"
      stroke="#298ee6"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
)

/* ─── Lya Gradient Avatar ─── */
const LyaGradientOrb = ({ size = 48 }: { size?: number }) => {
  const { name, avatarSrc } = defaultAssistantIdentity()
  return (
    <img
      src={avatarSrc}
      alt={name}
      className="rounded-full object-cover shrink-0"
      style={{ width: size, height: size }}
      draggable={false}
    />
  )
}

/* ─── Exclusivo Badge Icon ─── */
const ExclusivoIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
    <circle cx="8" cy="8" r="8" fill="#D4A843" />
    <path
      d="M4.5 8.5L6.5 10.5L11.5 5.5"
      stroke="white"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

/* ─── Arrow Icons for onboarding ─── */
const ArrowLeftIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
    <path
      d="M12 15l-5-5 5-5"
      stroke="#298ee6"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)
const ArrowRightIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
    <path
      d="M8 5l5 5-5 5"
      stroke="#298ee6"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)
const ArrowUpIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
    <path
      d="M5 12l5-5 5 5"
      stroke="#298ee6"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

/* ─── Onboarding Storage Key ─── */
const ONBOARDING_KEY = 'portal-discover-onboarding-seen'

/* ─── Onboarding Modal ─── */
const OnboardingModal = ({ onClose }: { onClose: () => void }) => {
  const backdropRef = useRef<HTMLDivElement>(null)
  const { name: assistantName } = defaultAssistantIdentity()

  return (
    <div
      ref={backdropRef}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4"
      onClick={(e) => {
        if (e.target === backdropRef.current) onClose()
      }}
    >
      <div className="relative bg-white rounded-3xl max-w-[520px] w-full p-8 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 size-8 rounded-full flex items-center justify-center hover:bg-[#f2f2f2] transition-colors text-[#808080] hover:text-[#1a1a1a]"
          aria-label="Fechar"
        >
          <Dismiss20Regular className="size-5" />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <LyaGradientOrb size={40} />
          <h2 className="font-manrope font-bold text-lg text-[#1a1a1a]">
            {assistantName}, sua assistente
          </h2>
        </div>

        <p className="font-manrope text-sm text-[#595959] leading-6 mb-6">
          Aqui eu apresento imoveis para voce como um jogo onde voce pode
          Favoritar ou Descartar. Imoveis Favoritados podem ser comparados e ate
          mesmo tracar rotas para uma visita. Os descartados ficam ocultos e nao
          sao mais sugeridos.
        </p>

        <div className="grid grid-cols-3 gap-3">
          <div className="flex flex-col items-center gap-3 p-4 rounded-2xl border border-[#e8e8e8] bg-[#fafafa]">
            <div className="flex items-center gap-1.5">
              <ArrowLeftIcon />
              <div className="size-8 rounded-lg bg-[#404040] flex items-center justify-center">
                <DismissIcon filled />
              </div>
            </div>
            <div className="text-center">
              <p className="font-manrope text-xs text-[#595959] leading-4">
                Arraste para{' '}
                <span className="font-bold text-[#298ee6]">esquerda</span>
              </p>
              <p className="font-manrope text-xs text-[#595959] leading-4">
                ou clique no icone para
              </p>
              <p className="font-manrope text-xs font-bold text-[#298ee6] leading-4">
                Descartar.
              </p>
            </div>
          </div>

          <div className="flex flex-col items-center gap-3 p-4 rounded-2xl border border-[#e8e8e8] bg-[#fafafa]">
            <div className="flex items-center gap-1.5">
              <ArrowUpIcon />
              <div
                className="size-8 rounded-full flex items-center justify-center"
                style={{ color: '#f06292' }}
              >
                <HeartIcon filled />
              </div>
            </div>
            <div className="text-center">
              <p className="font-manrope text-xs text-[#595959] leading-4">
                Arraste para{' '}
                <span className="font-bold text-[#298ee6]">direita</span>
              </p>
              <p className="font-manrope text-xs text-[#595959] leading-4">
                ou clique no icone para
              </p>
              <p className="font-manrope text-xs font-bold text-[#298ee6] leading-4">
                Favoritar.
              </p>
            </div>
          </div>

          <div className="flex flex-col items-center gap-3 p-4 rounded-2xl border border-[#e8e8e8] bg-[#fafafa]">
            <div className="flex items-center gap-1.5">
              <ArrowRightIcon />
              <div
                className="size-8 rounded-full flex items-center justify-center"
                style={{ color: '#298ee6' }}
              >
                <PinPlusIcon filled />
              </div>
            </div>
            <div className="text-center">
              <p className="font-manrope text-xs text-[#595959] leading-4">
                Arraste para{' '}
                <span className="font-bold text-[#298ee6]">cima</span>
              </p>
              <p className="font-manrope text-xs text-[#595959] leading-4">
                ou clique no icone para
              </p>
              <p className="font-manrope text-xs font-bold text-[#298ee6] leading-4">
                adicionar em Visitas.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center gap-1 mt-6">
          <div className="flex items-center justify-center gap-1 px-3 py-2 rounded-full bg-[#f2f2f2]">
            <div className="size-8 rounded-lg flex items-center justify-center text-[#595959]">
              <DismissIcon />
            </div>
            <div
              className="size-10 rounded-full flex items-center justify-center text-[#595959]"
              style={{
                backgroundColor: 'rgba(255,255,255,0.6)',
                border: '2px solid rgba(0,0,0,0.04)',
              }}
            >
              <PinPlusIcon />
            </div>
            <div className="size-8 rounded-full flex items-center justify-center text-[#595959]">
              <HeartIcon />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════
   ACTION FEEDBACK ANIMATIONS (CSS Keyframes, GPU-accelerated)
   ═══════════════════════════════════════════════════════════ */

const ACTION_ANIMATION_STYLES = `
@keyframes lya-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

/* ─ Discard: scale + shake ─ */
@keyframes discard-icon-in {
  0%   { transform: scale(0.3) rotate(0deg); opacity: 0; }
  40%  { transform: scale(1.3) rotate(0deg); opacity: 1; }
  50%  { transform: scale(1.2) rotate(-8deg); }
  60%  { transform: scale(1.2) rotate(8deg); }
  70%  { transform: scale(1.2) rotate(-4deg); }
  80%  { transform: scale(1.15) rotate(2deg); }
  100% { transform: scale(1.0) rotate(0deg); opacity: 1; }
}
@keyframes discard-ring {
  0%   { transform: scale(0.3); opacity: 0.8; border-width: 4px; }
  100% { transform: scale(2.2); opacity: 0; border-width: 0px; }
}
@keyframes discard-particle {
  0%   { transform: translate(0,0) scale(1); opacity: 0.9; }
  100% { transform: translate(var(--px), var(--py)) scale(0); opacity: 0; }
}

/* ─ Favorite: pulse + burst + mini hearts ─ */
@keyframes fav-icon-in {
  0%   { transform: scale(0.3); opacity: 0; }
  50%  { transform: scale(1.4); opacity: 1; }
  65%  { transform: scale(0.95); }
  80%  { transform: scale(1.15); }
  100% { transform: scale(1.0); opacity: 1; }
}
@keyframes fav-ring {
  0%   { transform: scale(0.4); opacity: 0.7; }
  100% { transform: scale(2.5); opacity: 0; }
}
@keyframes fav-heart-particle {
  0%   { transform: translate(0,0) scale(1) rotate(var(--rot)); opacity: 1; }
  100% { transform: translate(var(--px), var(--py)) scale(0.3) rotate(var(--rot)); opacity: 0; }
}

/* ─ Visit: scale + ripple ─ */
@keyframes visit-icon-in {
  0%   { transform: scale(0.3) translateY(10px); opacity: 0; }
  50%  { transform: scale(1.3) translateY(-4px); opacity: 1; }
  70%  { transform: scale(0.95) translateY(0); }
  100% { transform: scale(1.0) translateY(0); opacity: 1; }
}
@keyframes visit-ripple {
  0%   { transform: scale(0.3); opacity: 0.6; }
  100% { transform: scale(2.8); opacity: 0; }
}
@keyframes visit-particle {
  0%   { transform: translate(0,0) scale(1); opacity: 0.8; }
  100% { transform: translate(var(--px), var(--py)) scale(0); opacity: 0; }
}

/* ─ Undo: icon enters then splits in half ─ */
@keyframes undo-icon-in {
  0%   { transform: scale(0.3); opacity: 0; }
  45%  { transform: scale(1.2); opacity: 1; }
  60%  { transform: scale(1.0); }
  100% { transform: scale(1.0); opacity: 1; }
}
@keyframes undo-split-left {
  0%   { transform: translate(0,0) rotate(0deg); opacity: 1; }
  100% { transform: translate(-18px, 12px) rotate(-18deg); opacity: 0; }
}
@keyframes undo-split-right {
  0%   { transform: translate(0,0) rotate(0deg); opacity: 1; }
  100% { transform: translate(18px, 12px) rotate(18deg); opacity: 0; }
}
`

/* ─── Undo-aware color palette ─── */
const UNDO_GREY = '#a0a0a0'
const UNDO_GREY_LIGHT = '#c0c0c0'
const UNDO_BG = '#909090'

/* ─── Broken heart icon (splits into left + right halves) ─── */
const BrokenHeartIcon = () => (
  <div className="relative w-16 h-16 flex items-center justify-center">
    {/* Left half */}
    <div
      className="absolute"
      style={{
        clipPath: 'inset(0 50% 0 0)',
        animation: 'undo-split-left 300ms 200ms ease-in forwards',
      }}
    >
      <svg width="64" height="64" viewBox="0 0 24 24" fill="#ffffff">
        <path d="M12.82 5.58L12 6.4l-.82-.82a5.375 5.375 0 0 0-7.606 0 5.375 5.375 0 0 0 0 7.606L12 21.58l8.426-8.394a5.375 5.375 0 0 0 0-7.606 5.375 5.375 0 0 0-7.606 0z" />
      </svg>
    </div>
    {/* Right half */}
    <div
      className="absolute"
      style={{
        clipPath: 'inset(0 0 0 50%)',
        animation: 'undo-split-right 300ms 200ms ease-in forwards',
      }}
    >
      <svg width="64" height="64" viewBox="0 0 24 24" fill="#ffffff">
        <path d="M12.82 5.58L12 6.4l-.82-.82a5.375 5.375 0 0 0-7.606 0 5.375 5.375 0 0 0 0 7.606L12 21.58l8.426-8.394a5.375 5.375 0 0 0 0-7.606 5.375 5.375 0 0 0-7.606 0z" />
      </svg>
    </div>
    {/* Crack line (vertical zigzag) */}
    <svg
      className="absolute"
      width="64"
      height="64"
      viewBox="0 0 24 24"
      fill="none"
      style={{
        opacity: 0,
        animation: 'undo-icon-in 250ms 150ms ease-out forwards',
      }}
    >
      <path
        d="M12 4 L10.5 8 L13.5 11 L10.5 14 L12 21"
        stroke="rgba(0,0,0,0.25)"
        strokeWidth="0.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  </div>
)

/* ─── Broken pin icon (splits into left + right halves) ─── */
const BrokenPinIcon = () => (
  <div className="relative w-16 h-16 flex items-center justify-center">
    {/* Left half */}
    <div
      className="absolute"
      style={{
        clipPath: 'inset(0 50% 0 0)',
        animation: 'undo-split-left 300ms 200ms ease-in forwards',
      }}
    >
      <svg width="64" height="64" viewBox="0 0 24 24" fill="#ffffff">
        <path d="M12 2a7.5 7.5 0 0 1 7.5 7.5c0 2.568-1.263 4.862-3.137 7.069a25.2 25.2 0 0 1-3.476 3.39l-.387.31-.5.371-.5-.37-.387-.311a25.2 25.2 0 0 1-3.476-3.39C5.763 14.363 4.5 12.069 4.5 9.5A7.5 7.5 0 0 1 12 2z" />
        <line
          x1="12"
          y1="6.5"
          x2="12"
          y2="12.5"
          stroke={UNDO_BG}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <line
          x1="9"
          y1="9.5"
          x2="15"
          y2="9.5"
          stroke={UNDO_BG}
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    </div>
    {/* Right half */}
    <div
      className="absolute"
      style={{
        clipPath: 'inset(0 0 0 50%)',
        animation: 'undo-split-right 300ms 200ms ease-in forwards',
      }}
    >
      <svg width="64" height="64" viewBox="0 0 24 24" fill="#ffffff">
        <path d="M12 2a7.5 7.5 0 0 1 7.5 7.5c0 2.568-1.263 4.862-3.137 7.069a25.2 25.2 0 0 1-3.476 3.39l-.387.31-.5.371-.5-.37-.387-.311a25.2 25.2 0 0 1-3.476-3.39C5.763 14.363 4.5 12.069 4.5 9.5A7.5 7.5 0 0 1 12 2z" />
        <line
          x1="12"
          y1="6.5"
          x2="12"
          y2="12.5"
          stroke={UNDO_BG}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <line
          x1="9"
          y1="9.5"
          x2="15"
          y2="9.5"
          stroke={UNDO_BG}
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    </div>
    {/* Crack line */}
    <svg
      className="absolute"
      width="64"
      height="64"
      viewBox="0 0 24 24"
      fill="none"
      style={{
        opacity: 0,
        animation: 'undo-icon-in 250ms 150ms ease-out forwards',
      }}
    >
      <path
        d="M12 3 L10.8 7 L13.2 10 L10.8 13 L12 18"
        stroke="rgba(0,0,0,0.25)"
        strokeWidth="0.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  </div>
)

/* ─── Discard animation overlay ─── */
const DiscardAnimation = ({ undo }: { undo?: boolean }) => (
  <div className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none">
    <div
      className="absolute inset-0 rounded-3xl"
      style={{
        backgroundColor: undo ? 'rgba(160,160,160,0.35)' : 'rgba(64,64,64,0.4)',
      }}
    />
    <div
      className="absolute rounded-full"
      style={{
        width: 100,
        height: 100,
        borderColor: undo ? UNDO_GREY : '#808080',
        animation: 'discard-ring 400ms ease-out forwards',
      }}
    />
    {[
      { px: '-50px', py: '-40px' },
      { px: '55px', py: '-35px' },
      { px: '-40px', py: '50px' },
      { px: '50px', py: '45px' },
      { px: '-60px', py: '5px' },
      { px: '65px', py: '-5px' },
    ].map((p, i) => (
      <div
        key={i}
        className="absolute w-2.5 h-2.5 rounded-full"
        style={
          {
            backgroundColor: undo ? UNDO_GREY_LIGHT : '#808080',
            '--px': p.px,
            '--py': p.py,
            animation: `discard-particle 400ms ${60 + i * 30}ms ease-out forwards`,
          } as React.CSSProperties
        }
      />
    ))}
    <div
      style={{
        animation:
          'discard-icon-in 450ms cubic-bezier(.17,.67,.35,1.2) forwards',
      }}
    >
      <div
        className="w-20 h-20 rounded-full flex items-center justify-center shadow-lg"
        style={{ backgroundColor: undo ? UNDO_BG : '#404040' }}
      >
        <LargeDismissIcon />
      </div>
    </div>
  </div>
)

/* ─── Favorite animation overlay ─── */
const FavoriteAnimation = ({ undo }: { undo?: boolean }) => (
  <div className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none">
    <div
      className="absolute inset-0 rounded-3xl"
      style={{
        backgroundColor: undo
          ? 'rgba(160,160,160,0.25)'
          : 'rgba(240,98,146,0.3)',
      }}
    />
    <div
      className="absolute rounded-full border-2"
      style={{
        borderColor: undo ? UNDO_GREY : '#f06292',
        width: 80,
        height: 80,
        animation: 'fav-ring 450ms ease-out forwards',
      }}
    />
    <div
      className="absolute rounded-full border"
      style={{
        borderColor: undo ? UNDO_GREY_LIGHT : '#f8a4c0',
        width: 80,
        height: 80,
        animation: 'fav-ring 450ms 80ms ease-out forwards',
      }}
    />
    {[
      { px: '-55px', py: '-50px', rot: '-15deg' },
      { px: '60px', py: '-45px', rot: '20deg' },
      { px: '-50px', py: '55px', rot: '10deg' },
      { px: '55px', py: '50px', rot: '-25deg' },
      { px: '0px', py: '-65px', rot: '5deg' },
      { px: '-65px', py: '0px', rot: '-10deg' },
      { px: '65px', py: '5px', rot: '15deg' },
      { px: '0px', py: '60px', rot: '-5deg' },
    ].map((p, i) => (
      <div
        key={i}
        className="absolute"
        style={
          {
            '--px': p.px,
            '--py': p.py,
            '--rot': p.rot,
            animation: `fav-heart-particle 500ms ${50 + i * 35}ms ease-out forwards`,
          } as React.CSSProperties
        }
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill={undo ? UNDO_GREY : '#f06292'}
        >
          <path d="M12.82 5.58L12 6.4l-.82-.82a5.375 5.375 0 0 0-7.606 0 5.375 5.375 0 0 0 0 7.606L12 21.58l8.426-8.394a5.375 5.375 0 0 0 0-7.606 5.375 5.375 0 0 0-7.606 0z" />
        </svg>
      </div>
    ))}
    <div
      style={{
        animation: undo
          ? 'undo-icon-in 480ms cubic-bezier(.17,.67,.35,1.2) forwards'
          : 'fav-icon-in 480ms cubic-bezier(.17,.67,.35,1.3) forwards',
      }}
    >
      <div
        className="w-20 h-20 rounded-full flex items-center justify-center shadow-lg"
        style={{ backgroundColor: undo ? UNDO_BG : '#f06292' }}
      >
        {undo ? <BrokenHeartIcon /> : <LargeHeartIcon />}
      </div>
    </div>
  </div>
)

/* ─── Visit animation overlay ─── */
const VisitAnimation = ({ undo }: { undo?: boolean }) => (
  <div className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none">
    <div
      className="absolute inset-0 rounded-3xl"
      style={{
        backgroundColor: undo
          ? 'rgba(160,160,160,0.2)'
          : 'rgba(41,142,230,0.25)',
      }}
    />
    <div
      className="absolute rounded-full border-2"
      style={{
        borderColor: undo ? UNDO_GREY : '#298ee6',
        width: 80,
        height: 80,
        animation: 'visit-ripple 500ms ease-out forwards',
      }}
    />
    <div
      className="absolute rounded-full border"
      style={{
        borderColor: undo ? `${UNDO_GREY}99` : 'rgba(41,142,230,0.6)',
        width: 80,
        height: 80,
        animation: 'visit-ripple 500ms 100ms ease-out forwards',
      }}
    />
    <div
      className="absolute rounded-full border"
      style={{
        borderColor: undo ? `${UNDO_GREY}4D` : 'rgba(41,142,230,0.3)',
        width: 80,
        height: 80,
        animation: 'visit-ripple 500ms 200ms ease-out forwards',
      }}
    />
    {[
      { px: '-50px', py: '-55px' },
      { px: '55px', py: '-50px' },
      { px: '-55px', py: '45px' },
      { px: '50px', py: '50px' },
      { px: '0px', py: '-60px' },
      { px: '-60px', py: '0px' },
    ].map((p, i) => (
      <div
        key={i}
        className="absolute w-2 h-2 rounded-full"
        style={
          {
            backgroundColor: undo ? UNDO_GREY : '#298ee6',
            '--px': p.px,
            '--py': p.py,
            animation: `visit-particle 450ms ${70 + i * 40}ms ease-out forwards`,
          } as React.CSSProperties
        }
      />
    ))}
    <div
      style={{
        animation: undo
          ? 'undo-icon-in 450ms cubic-bezier(.17,.67,.35,1.2) forwards'
          : 'visit-icon-in 450ms cubic-bezier(.17,.67,.35,1.2) forwards',
      }}
    >
      <div
        className="w-20 h-20 rounded-full flex items-center justify-center shadow-lg"
        style={{ backgroundColor: undo ? UNDO_BG : '#298ee6' }}
      >
        {undo ? <BrokenPinIcon /> : <LargePinIcon />}
      </div>
    </div>
  </div>
)

/* ─── Swipe direction type ─── */
type SwipeDirection = 'left' | 'right' | 'up' | null

/* ─── Swipe threshold constants ─── */
const SWIPE_THRESHOLD = 80
const SWIPE_VELOCITY_THRESHOLD = 0.5

/* ─── Animation timing ─── */
const ANIM_ICON_DURATION = 480 // icon animation phase
const ANIM_EXIT_DELAY = 120 // overlap: card starts exiting before anim fully ends
const CARD_EXIT_DURATION = 350 // card flies out

/* ═══════════════════════════════════════════
   MAIN COMPONENT
   ═══════════════════════════════════════════ */

export const DiscoverPage = () => {
  const { isDark } = useTheme()
  // Fundos "vidro" da barra de baixo e da área do deck. O dark mode do site
  // repinta CLASSES com hex, mas estes são `style` inline (o CSS não alcança),
  // então trocamos a cor aqui pelo tema — senão viram uma faixa branca no escuro.
  const glassBg = isDark
    ? 'linear-gradient(180deg, rgba(34,43,54,0.6) 0%, rgba(34,43,54,0) 100%), linear-gradient(90deg, rgba(22,28,36,0.96) 0%, rgba(22,28,36,0.96) 100%)'
    : 'linear-gradient(180deg, rgba(217, 226, 231, 0.2) 0%, rgba(217, 226, 231, 0) 100%), linear-gradient(90deg, rgba(255, 255, 255, 0.95) 0%, rgba(255, 255, 255, 0.95) 100%)'
  const deckBg = isDark
    ? 'linear-gradient(180deg, #141a21 0%, #111821 100%)'
    : 'linear-gradient(180deg, rgba(203, 203, 203, 0.2) 0%, rgba(203, 203, 203, 0) 100%), linear-gradient(90deg, rgb(255, 255, 255) 0%, rgb(255, 255, 255) 100%)'
  const raisedBtnBg = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.6)'
  // Card congelado durante a animação de saída. Sem isso o like re-renderizava
  // o card com o PRÓXIMO imóvel no meio do coração: favoritar remove o imóvel
  // do deck (filtro abaixo) na hora, e a mesma posição da lista passava a
  // apontar pro seguinte antes da animação acabar.
  const [exitingProperty, setExitingProperty] = useState<
    (typeof properties)[number] | null
  >(null)
  const [exitDirection, setExitDirection] = useState<SwipeDirection>(null)
  const [isAnimating, setIsAnimating] = useState(false)
  const [isChatOpen, setIsChatOpen] = useState(false)
  const [isFilterOpen, setIsFilterOpen] = useState(false)

  // Action animation state: which animation is playing + whether it's an undo
  const [activeAnimation, setActiveAnimation] = useState<SwipeDirection>(null)
  const [isUndoAnimation, setIsUndoAnimation] = useState(false)

  // Onboarding
  const [showOnboarding, setShowOnboarding] = useState(false)
  useEffect(() => {
    try {
      const seen = localStorage.getItem(ONBOARDING_KEY)
      if (!seen) setShowOnboarding(true)
    } catch {
      /* SSR safe */
    }
  }, [])
  const handleCloseOnboarding = () => {
    setShowOnboarding(false)
    try {
      localStorage.setItem(ONBOARDING_KEY, 'true')
    } catch {
      /* noop */
    }
  }

  // Drag state
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const dragStart = useRef({ x: 0, y: 0, time: 0 })
  const cardRef = useRef<HTMLDivElement>(null)

  const { properties, loading, filters, total, updateFilters, clearFilters } =
    usePropertySearch()
  const { lists, defaultListId, addToList } = useFavorites()

  const {
    discardIds,
    favoriteIds,
    visitIds,
    toggleDiscard,
    toggleFavorite,
    toggleVisit,
    isDiscarded,
    isFavorite,
    isVisited,
  } = usePropertyActions()

  // Deck alimentado pela MESMA busca real do /busca (Abyara via SDR, filtro de
  // parceria + fotos reais). Tira vendidos e o que já teve ação — ao favoritar/
  // descartar/visitar, o imóvel some do deck.
  const discoverProperties = properties.filter(
    (p) =>
      !p.sold &&
      !discardIds.has(p.id) &&
      !favoriteIds.has(p.id) &&
      !visitIds.has(p.id),
  )

  // O deck é uma fila: agir num card o REMOVE da lista (filtro acima), então o
  // topo (posição 0) já avança sozinho — não existe índice pra incrementar.
  // Incrementar aqui era o 2º bug: pulava um imóvel a cada ação sem ninguém ver.
  const deckHead = discoverProperties.length > 0 ? discoverProperties[0] : null
  const property = exitingProperty ?? deckHead

  const discarded = property ? isDiscarded(property.id) : false
  const visited = property ? isVisited(property.id) : false
  const favorited = property ? isFavorite(property.id) : false

  // Determine swipe intent from current drag offset
  const getSwipeIntent = useCallback(
    (dx: number, dy: number): SwipeDirection => {
      const absDx = Math.abs(dx)
      const absDy = Math.abs(dy)
      if (absDx < SWIPE_THRESHOLD && absDy < SWIPE_THRESHOLD) return null
      if (dy < -SWIPE_THRESHOLD && absDy > absDx) return 'up'
      if (dx < -SWIPE_THRESHOLD && absDx > absDy) return 'left'
      if (dx > SWIPE_THRESHOLD && absDx > absDy) return 'right'
      return null
    },
    [],
  )

  const advanceCard = useCallback(() => {
    // Solta o card congelado — o deck já avançou sozinho (a ação removeu o
    // imóvel da fila), então aqui é só limpar o estado da animação.
    setExitingProperty(null)
    setExitDirection(null)
    setActiveAnimation(null)
    setIsUndoAnimation(false)
    setIsAnimating(false)
    setDragOffset({ x: 0, y: 0 })
  }, [])

  const executeSwipe = useCallback(
    (dir: SwipeDirection) => {
      if (!property || !dir || isAnimating) return
      setIsAnimating(true)
      // Congela o card ANTES de persistir: a ação abaixo tira o imóvel do deck
      // no mesmo render, e a animação precisa terminar mostrando o card certo.
      setExitingProperty(property)
      setDragOffset({ x: 0, y: 0 })

      // No undo in discover — actions are always one-way (add only)
      setIsUndoAnimation(false)
      setActiveAnimation(dir)

      // Execute the action immediately (persist) — always adds, never removes
      if (dir === 'left') toggleDiscard(property.id, property)
      else if (dir === 'right') {
        toggleFavorite(property.id, property)
        // Auto-add to default/most recent list if lists exist
        if (lists.length > 0) {
          const targetListId = defaultListId || lists[lists.length - 1].id
          addToList(targetListId, property.id)
        }
      } else if (dir === 'up') toggleVisit(property.id, property)

      // Phase 2: Start card exit (overlaps with end of animation)
      setTimeout(() => {
        setExitDirection(dir)
      }, ANIM_ICON_DURATION - ANIM_EXIT_DELAY)

      // Phase 3: Advance to next card
      setTimeout(
        () => {
          advanceCard()
        },
        ANIM_ICON_DURATION - ANIM_EXIT_DELAY + CARD_EXIT_DURATION,
      )
    },
    [
      property,
      isAnimating,
      isDiscarded,
      isFavorite,
      isVisited,
      toggleDiscard,
      toggleFavorite,
      toggleVisit,
      advanceCard,
      lists,
      defaultListId,
      addToList,
    ],
  )

  // Button handlers
  const handleDismiss = () => executeSwipe('left')
  const handleFavorite = () => executeSwipe('right')
  const handleTour = () => executeSwipe('up')

  /* ─── Pointer events for drag/swipe ─── */
  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (isAnimating || !property) return
      setIsDragging(true)
      dragStart.current = { x: e.clientX, y: e.clientY, time: Date.now() }
      ;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)
    },
    [isAnimating, property],
  )

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!isDragging) return
      const dx = e.clientX - dragStart.current.x
      const dy = e.clientY - dragStart.current.y
      setDragOffset({ x: dx, y: dy })
    },
    [isDragging],
  )

  const handlePointerUp = useCallback(
    (e: React.PointerEvent) => {
      if (!isDragging) return
      setIsDragging(false)

      const dx = e.clientX - dragStart.current.x
      const dy = e.clientY - dragStart.current.y
      const dt = (Date.now() - dragStart.current.time) / 1000
      const velocity = Math.sqrt(dx * dx + dy * dy) / dt

      let intent = getSwipeIntent(dx, dy)
      if (!intent && velocity > SWIPE_VELOCITY_THRESHOLD * 1000) {
        const absDx = Math.abs(dx)
        const absDy = Math.abs(dy)
        if (dy < 0 && absDy > absDx) intent = 'up'
        else if (dx < 0 && absDx > absDy) intent = 'left'
        else if (dx > 0 && absDx > absDy) intent = 'right'
      }

      if (intent) {
        executeSwipe(intent)
      } else {
        setDragOffset({ x: 0, y: 0 })
      }
    },
    [isDragging, getSwipeIntent, executeSwipe],
  )

  /* ─── Card transform ─── */
  const getCardTransform = () => {
    if (exitDirection) {
      switch (exitDirection) {
        case 'left':
          return 'translate(-150%, 0) rotate(-15deg)'
        case 'right':
          return 'translate(150%, 0) rotate(15deg)'
        case 'up':
          return 'translate(0, -150%) rotate(0deg)'
      }
    }
    if (isDragging || dragOffset.x !== 0 || dragOffset.y !== 0) {
      const rotation = dragOffset.x * 0.05
      return `translate(${dragOffset.x}px, ${dragOffset.y}px) rotate(${rotation}deg)`
    }
    return 'translate(0, 0) rotate(0deg)'
  }

  const getCardOpacity = () => {
    if (exitDirection) return 0
    return 1
  }

  /* ─── Swipe visual indicator ─── */
  const currentSwipeIntent = isDragging
    ? getSwipeIntent(dragOffset.x, dragOffset.y)
    : null

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Global animation keyframes */}
      <style>{ACTION_ANIMATION_STYLES}</style>

      {/* Sticky Header */}
      <Navbar />

      <div
        className="relative w-full flex-1 overflow-hidden"
        style={{ backgroundImage: deckBg }}
      >
        {/* Swipe direction overlays (during drag) */}
        {isDragging && currentSwipeIntent && (
          <div className="absolute inset-0 z-30 pointer-events-none flex items-center justify-center">
            {currentSwipeIntent === 'left' && (
              <div className="absolute left-4 top-1/2 -translate-y-1/2 flex items-center gap-2 px-4 py-3 rounded-2xl bg-[#404040]/90 text-white shadow-lg">
                <DismissIcon filled />
                <span className="font-manrope font-bold text-sm">
                  Descartar
                </span>
              </div>
            )}
            {currentSwipeIntent === 'right' && (
              <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2 px-4 py-3 rounded-2xl bg-[#f06292]/90 text-white shadow-lg">
                <HeartIcon filled />
                <span className="font-manrope font-bold text-sm">
                  Favoritar
                </span>
              </div>
            )}
            {currentSwipeIntent === 'up' && (
              <div className="absolute top-8 left-1/2 -translate-x-1/2 flex items-center gap-2 px-4 py-3 rounded-2xl bg-[#298ee6]/90 text-white shadow-lg">
                <PinPlusIcon filled />
                <span className="font-manrope font-bold text-sm">
                  Agendar visita
                </span>
              </div>
            )}
          </div>
        )}

        {/* Card section */}
        <div className="absolute top-0 bottom-0 left-0 right-0 flex flex-col items-center pt-6 px-8 overflow-hidden">
          {/* Loading state — enquanto a busca real não voltou */}
          {!property && loading && (
            <div className="flex flex-col items-center justify-center flex-1 gap-4 text-center">
              <div
                className="w-10 h-10 rounded-full border-[3px] border-[#e8e8e8] border-t-[#298ee6]"
                style={{ animation: 'lya-spin 0.8s linear infinite' }}
              />
              <p className="font-manrope text-sm text-[#808080]">
                Buscando imoveis para voce…
              </p>
            </div>
          )}

          {/* Empty state — busca concluída, deck vazio */}
          {!property && !loading && (
            <div className="flex flex-col items-center justify-center flex-1 gap-4 text-center">
              <div className="w-20 h-20 rounded-full bg-[#f2f2f2] flex items-center justify-center">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M12.82 5.58L12 6.4l-.82-.82a5.375 5.375 0 0 0-7.606 0 5.375 5.375 0 0 0 0 7.606L12 21.58l8.426-8.394a5.375 5.375 0 0 0 0-7.606 5.375 5.375 0 0 0-7.606 0z"
                    fill="#808080"
                  />
                </svg>
              </div>
              <h2 className="font-manrope text-lg font-bold text-[#1a1a1a]">
                Sem mais imoveis para mostrar
              </h2>
              <p className="font-manrope text-sm text-[#808080] max-w-[280px]">
                Voce ja viu todos os imoveis disponiveis. Tente ajustar seus
                filtros ou restaure imoveis descartados.
              </p>
            </div>
          )}

          {/* Property card */}
          {property && (
            <div
              ref={cardRef}
              className="relative w-full max-w-[328px] flex-1 min-h-0 rounded-3xl overflow-hidden select-none"
              style={{
                aspectRatio: '328 / 544',
                transform: getCardTransform(),
                opacity: getCardOpacity(),
                transition: isDragging
                  ? 'none'
                  : `transform ${CARD_EXIT_DURATION}ms cubic-bezier(.4,.2,.2,1), opacity ${CARD_EXIT_DURATION}ms ease`,
                cursor: isAnimating
                  ? 'default'
                  : isDragging
                    ? 'grabbing'
                    : 'grab',
                touchAction: 'none',
              }}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
            >
              {/* Card image — PropertyImage (next/image), NÃO <img> cru: a foto
                  original do R2 chega a 2,7MB e o deck pré-carrega os próximos
                  cards; otimizada cai pra ~60KB por card. */}
              <div className="absolute inset-0 pointer-events-none">
                <PropertyImage
                  src={property.image}
                  title={property.title}
                  sizes="(max-width: 640px) 100vw, 480px"
                  priority
                  draggable={false}
                />
              </div>

              {/* Gradient overlay */}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(38,38,38,0) 50%, rgba(38,38,38,0.8) 59.33%)',
                  mixBlendMode: 'multiply',
                }}
              />

              {/* Swipe intent color tint on card (during drag) */}
              {isDragging && currentSwipeIntent === 'left' && (
                <div className="absolute inset-0 bg-[#404040]/20 pointer-events-none z-20 rounded-3xl" />
              )}
              {isDragging && currentSwipeIntent === 'right' && (
                <div className="absolute inset-0 bg-[#f06292]/20 pointer-events-none z-20 rounded-3xl" />
              )}
              {isDragging && currentSwipeIntent === 'up' && (
                <div className="absolute inset-0 bg-[#298ee6]/20 pointer-events-none z-20 rounded-3xl" />
              )}

              {/* ═══ ACTION FEEDBACK ANIMATIONS (grey when undoing) ═══ */}
              {activeAnimation === 'left' && (
                <DiscardAnimation undo={isUndoAnimation} />
              )}
              {activeAnimation === 'right' && (
                <FavoriteAnimation undo={isUndoAnimation} />
              )}
              {activeAnimation === 'up' && (
                <VisitAnimation undo={isUndoAnimation} />
              )}

              {/* Top badges */}
              <div className="absolute top-0 left-0 right-0 p-4 flex gap-2 z-10 pointer-events-none">
                {property.badges.map((badge) => (
                  <span
                    key={badge}
                    className={`flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium font-manrope leading-4 ${
                      badge === 'Exclusivo'
                        ? 'bg-[#404040] text-white'
                        : 'bg-[#f2f2f2] text-[#1a1a1a]'
                    }`}
                  >
                    {badge === 'Exclusivo' && <ExclusivoIcon />}
                    {badge}
                  </span>
                ))}
              </div>

              {/* Bottom content */}
              <div className="absolute bottom-0 left-0 right-0 p-4 flex flex-col gap-4 z-10 pointer-events-none">
                <div>
                  <p className="font-manrope font-bold text-base leading-6 tracking-[-0.4px] text-white">
                    {property.title}
                  </p>
                  <p className="font-manrope font-medium text-xs leading-4 text-[#d8d8d8]">
                    {property.location}
                  </p>
                </div>

                {/* Specs — intervalo real do empreendimento */}
                <div className="flex items-center gap-6">
                  {areaRange(property) && (
                    <div className="flex items-center gap-2">
                      <AreaIcon className="size-4" color="#d8d8d8" />
                      <span className="font-manrope font-medium text-xs leading-4 text-[#d8d8d8]">
                        {areaRange(property)}
                      </span>
                    </div>
                  )}
                  {bedroomsRange(property) && (
                    <div className="flex items-center gap-2">
                      <BedroomIcon className="size-4" color="#d8d8d8" />
                      <span className="font-manrope font-medium text-xs leading-4 text-[#d8d8d8]">
                        {bedroomsRange(property)}
                      </span>
                    </div>
                  )}
                  {property.bathrooms > 0 && (
                    <div className="flex items-center gap-2">
                      <BathroomIcon className="size-4" color="#d8d8d8" />
                      <span className="font-manrope font-medium text-xs leading-4 text-[#d8d8d8]">
                        {property.bathrooms}
                      </span>
                    </div>
                  )}
                  {parkingRange(property) && (
                    <div className="flex items-center gap-2">
                      <ParkingIcon className="size-4" color="#d8d8d8" />
                      <span className="font-manrope font-medium text-xs leading-4 text-[#d8d8d8]">
                        {parkingRange(property)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex items-end w-full">
                  <div className="flex-1 flex flex-col">
                    <span className="font-manrope font-bold text-xs leading-4 text-white">
                      {SALE_LABEL}
                    </span>
                    <span className="font-manrope font-bold text-base leading-6 tracking-[-0.4px] text-white">
                      {salePriceValue(property)}
                    </span>
                  </div>
                  {hasRent(property) && (
                    <div className="flex-1 flex flex-col">
                      <span className="font-manrope font-bold text-xs leading-4 text-white">
                        {RENT_LABEL}
                      </span>
                      <span className="font-manrope font-bold text-base leading-6 tracking-[-0.4px] text-white">
                        {rentPriceValue(property)}
                      </span>
                    </div>
                  )}
                </div>

              </div>
            </div>
          )}

          {/* Espaçador pra barra de ações não cobrir o card. Era bg-white +
              multiply (no-op no claro), mas o dark mode repinta bg-white e o
              multiply virava uma faixa preta no rodapé (feedback do Ygor,
              13/08). Transparente rende igual no claro e some no escuro. */}
          <div className="w-full h-[104px] shrink-0" />
        </div>

        {/* Bottom Action Bar */}
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex items-center gap-2 z-20">
          {/* Lya avatar orb */}
          <button
            type="button"
            onClick={() => setIsChatOpen(true)}
            className="flex items-center p-2 rounded-full shadow-[0px_0px_1px_0px_rgba(26,26,26,0.1),0px_0px_24px_0px_rgba(26,26,26,0.3)] shrink-0 cursor-pointer"
            style={{
              backgroundImage: glassBg,
            }}
          >
            <LyaGradientOrb size={48} />
          </button>

          {/* Action icons bar */}
          <div
            className="flex items-center justify-center gap-1 px-3 py-2 rounded-full shrink-0"
            style={{
              backgroundImage: glassBg,
              boxShadow:
                'rgba(26, 26, 26, 0.1) 0px 0px 1px 0px, rgba(26, 26, 26, 0.3) 0px 0px 24px 0px',
            }}
          >
            <button
              type="button"
              onClick={handleDismiss}
              className="flex items-center justify-center size-10 rounded-lg transition-colors"
              style={{
                backgroundColor: discarded ? '#404040' : 'transparent',
                color: discarded ? '#ffffff' : '#595959',
              }}
              aria-label="Descartar"
            >
              <DismissIcon filled={discarded} />
            </button>

            <button
              type="button"
              onClick={handleTour}
              className="flex items-center justify-center size-12 rounded-full transition-colors"
              style={{
                backgroundColor: raisedBtnBg,
                border: '3px solid rgba(0,0,0,0.04)',
                boxShadow: `0 0 0 3px ${raisedBtnBg}`,
                color: visited ? '#298ee6' : '#595959',
              }}
              aria-label="Agendar visita"
            >
              <PinPlusIcon filled={visited} />
            </button>

            <button
              type="button"
              onClick={handleFavorite}
              className="flex items-center justify-center size-10 rounded-full transition-colors"
              style={{ color: favorited ? '#f06292' : '#595959' }}
              aria-label="Favoritar"
            >
              <HeartIcon filled={favorited} />
            </button>
          </div>

          {/* Filters */}
          <button
            type="button"
            onClick={() => setIsFilterOpen(true)}
            className="flex items-center justify-center size-14 rounded-full shadow-[0px_0px_1px_0px_rgba(26,26,26,0.1),0px_0px_24px_0px_rgba(26,26,26,0.3)] shrink-0 hover:opacity-90 transition-opacity cursor-pointer"
            style={{
              backgroundImage: glassBg,
            }}
            aria-label="Filtros"
          >
            <Options20Regular className="size-5 text-[#1a1a1a]" />
          </button>
        </div>
      </div>

      {/* Chat Panel */}
      <LyaChatPanel isOpen={isChatOpen} onClose={() => setIsChatOpen(false)} />

      {/* Filter Drawer */}
      <SearchFilterDrawer
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        filters={filters}
        total={total}
        onApply={(updates) => {
          updateFilters(updates)
          setIsFilterOpen(false)
        }}
        onClear={() => {
          clearFilters()
          setIsFilterOpen(false)
        }}
      />

      {/* Onboarding Modal */}
      {showOnboarding && <OnboardingModal onClose={handleCloseOnboarding} />}
    </div>
  )
}
