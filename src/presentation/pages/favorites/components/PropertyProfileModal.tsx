'use client'

import { useState } from 'react'
import { Dismiss24Regular } from '@fluentui/react-icons'
import type { FavoriteListProfile } from '@/presentation/contexts/FavoritesContext'

const PROPERTY_TYPES = [
  'Apartamento',
  'Casa',
  'Casa em condomínio',
  'Cobertura',
  'Studio',
  'Terreno',
  'Comercial',
]

interface PropertyProfileModalProps {
  isOpen: boolean
  listName: string
  onClose: () => void
  onSave: (profile: FavoriteListProfile) => void
  onSkip: () => void
}

export function PropertyProfileModal({
  isOpen,
  listName,
  onClose,
  onSave,
  onSkip,
}: PropertyProfileModalProps) {
  const [propertyType, setPropertyType] = useState('')
  const [location, setLocation] = useState('')
  const [priceMin, setPriceMin] = useState('')
  const [priceMax, setPriceMax] = useState('')
  const [bedrooms, setBedrooms] = useState<number | null>(null)
  const [bathrooms, setBathrooms] = useState<number | null>(null)
  const [parking, setParking] = useState<number | null>(null)

  if (!isOpen) return null

  const handleSave = () => {
    const profile: FavoriteListProfile = {}
    if (propertyType) profile.propertyType = propertyType
    if (location.trim()) profile.location = location.trim()
    if (priceMin) profile.priceMin = Number(priceMin)
    if (priceMax) profile.priceMax = Number(priceMax)
    if (bedrooms !== null) profile.bedrooms = bedrooms
    if (bathrooms !== null) profile.bathrooms = bathrooms
    if (parking !== null) profile.parking = parking
    onSave(profile)
  }

  const CountSelector = ({
    label,
    value,
    onChange,
  }: {
    label: string
    value: number | null
    onChange: (v: number | null) => void
  }) => (
    <div>
      <label className="block font-manrope text-xs text-[#808080] mb-2">{label}</label>
      <div className="flex gap-2">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(value === n ? null : n)}
            className={`size-10 rounded-xl font-manrope text-sm font-medium transition-colors ${
              value === n
                ? 'bg-[#298ee6] text-white'
                : 'border border-[#e8e8e8] text-[#595959] hover:border-[#298ee6] hover:text-[#298ee6]'
            }`}
          >
            {n}
            {n === 5 ? '+' : ''}
          </button>
        ))}
      </div>
    </div>
  )

  return (
    <div className="fixed inset-0 z-[60]" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40" />
      <div
        className="absolute inset-0 flex items-center justify-center p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-white rounded-2xl w-full max-w-[520px] p-8 shadow-2xl relative max-h-[90vh] overflow-y-auto">
          {/* Close */}
          <button
            type="button"
            onClick={onClose}
            className="absolute top-5 right-5 text-[#808080] hover:text-[#1a1a1a] transition-colors"
          >
            <Dismiss24Regular className="size-6" />
          </button>

          {/* Title */}
          <h2 className="font-manrope font-bold text-xl leading-7 tracking-[-0.6px] text-[#1a1a1a] mb-1">
            Perfil de imóvel
          </h2>
          <p className="font-manrope text-sm text-[#808080] mb-6">
            Defina o perfil de imóveis para a lista &ldquo;{listName}&rdquo;
          </p>

          <div className="flex flex-col gap-5">
            {/* Property Type */}
            <div>
              <label className="block font-manrope text-xs text-[#808080] mb-2">
                Tipo de imóvel
              </label>
              <div className="flex flex-wrap gap-2">
                {PROPERTY_TYPES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setPropertyType(propertyType === t ? '' : t)}
                    className={`px-4 py-2 rounded-full font-manrope text-xs font-medium transition-colors ${
                      propertyType === t
                        ? 'bg-[#298ee6] text-white'
                        : 'border border-[#e8e8e8] text-[#595959] hover:border-[#298ee6] hover:text-[#298ee6]'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {/* Location */}
            <div className="border border-[#e8e8e8] rounded-xl px-4 py-3 focus-within:border-[#298ee6] transition-colors">
              <label className="block font-manrope text-[10px] text-[#808080] mb-0.5">
                Localização
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Ex: São Paulo, Vila Madalena"
                className="w-full font-manrope text-sm text-[#1a1a1a] bg-transparent outline-none placeholder:text-[#b0b0b0]"
              />
            </div>

            {/* Price range */}
            <div>
              <label className="block font-manrope text-xs text-[#808080] mb-2">
                Faixa de preço
              </label>
              <div className="flex items-center gap-3">
                <div className="flex-1 border border-[#e8e8e8] rounded-xl px-4 py-3 focus-within:border-[#298ee6] transition-colors">
                  <label className="block font-manrope text-[10px] text-[#808080] mb-0.5">
                    Mínimo
                  </label>
                  <input
                    type="text"
                    value={priceMin}
                    onChange={(e) => setPriceMin(e.target.value.replace(/\D/g, ''))}
                    placeholder="R$ 0"
                    className="w-full font-manrope text-sm text-[#1a1a1a] bg-transparent outline-none placeholder:text-[#b0b0b0]"
                  />
                </div>
                <span className="font-manrope text-sm text-[#808080]">até</span>
                <div className="flex-1 border border-[#e8e8e8] rounded-xl px-4 py-3 focus-within:border-[#298ee6] transition-colors">
                  <label className="block font-manrope text-[10px] text-[#808080] mb-0.5">
                    Máximo
                  </label>
                  <input
                    type="text"
                    value={priceMax}
                    onChange={(e) => setPriceMax(e.target.value.replace(/\D/g, ''))}
                    placeholder="R$ 0"
                    className="w-full font-manrope text-sm text-[#1a1a1a] bg-transparent outline-none placeholder:text-[#b0b0b0]"
                  />
                </div>
              </div>
            </div>

            {/* Bedrooms */}
            <CountSelector label="Quartos" value={bedrooms} onChange={setBedrooms} />

            {/* Bathrooms */}
            <CountSelector label="Banheiros" value={bathrooms} onChange={setBathrooms} />

            {/* Parking */}
            <CountSelector label="Vagas" value={parking} onChange={setParking} />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-4 mt-8">
            <button
              type="button"
              onClick={onSkip}
              className="font-manrope text-sm font-semibold text-[#808080] hover:text-[#595959] transition-colors"
            >
              Pular
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-8 py-3 rounded-xl bg-[#298ee6] text-white font-manrope text-sm font-semibold hover:bg-[#2180d0] transition-colors"
            >
              Salvar perfil
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
