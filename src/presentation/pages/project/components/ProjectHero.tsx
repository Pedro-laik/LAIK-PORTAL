'use client'

import { BedroomIcon, AreaIcon, BathroomIcon, ParkingIcon } from '@/presentation/components/icons/PropertyIcons'
import { ON_REQUEST, hasPriceValue } from '@/presentation/utils/priceLabel'
import type { IProject } from '@/domain/models'

interface ProjectHeroProps {
  project: IProject
}

export const ProjectHero = ({ project }: ProjectHeroProps) => {
  return (
    <div className="relative w-full rounded-2xl overflow-hidden" style={{ height: 520 }}>
      {/* Background image */}
      <img
        src={project.logoImage}
        alt={project.name}
        className="absolute inset-0 w-full h-full object-cover"
      />

      {/* Dark overlay gradient */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#1a1a1a]/90 via-[#1a1a1a]/50 to-[#1a1a1a]/25" />

      {/* Badges */}
      {project.badges.length > 0 && (
        <div className="absolute top-5 left-5 flex gap-2 z-10">
          {project.badges.map((badge) => (
            <span
              key={badge}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium font-manrope ${
                badge === 'Exclusivo'
                  ? 'bg-[#404040] text-white'
                  : badge === 'Lançamento'
                    ? 'bg-[#298ee6] text-white'
                    : 'bg-[#f2f2f2] text-[#1a1a1a]'
              }`}
            >
              {badge === 'Exclusivo' && (
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                  <circle cx="8" cy="8" r="8" fill="#D4A843" />
                  <path d="M4.5 8.5L6.5 10.5L11.5 5.5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
              {badge}
            </span>
          ))}
        </div>
      )}

      {/* Content overlaid at bottom */}
      <div className="absolute inset-x-0 bottom-0 p-8 sm:p-10 z-10 flex flex-col items-start">
        {/* Project name — serif, large */}
        <h2 className="font-serif text-4xl sm:text-5xl lg:text-6xl leading-tight font-bold text-white tracking-wide italic mb-1">
          {project.name}
        </h2>
        <p className="font-manrope font-bold text-base sm:text-lg text-white/90 mb-6">
          {project.subtitle}
        </p>

        {/* Specs row */}
        <div className="flex flex-wrap gap-x-6 gap-y-2 mb-6">
          <div className="flex items-center gap-2">
            <BedroomIcon className="size-5 text-white/70" />
            <span className="font-manrope font-medium text-sm text-white/90">
              {project.bedroomsRange} quartos
            </span>
          </div>
          <div className="flex items-center gap-2">
            <AreaIcon className="size-5 text-white/70" />
            <span className="font-manrope font-medium text-sm text-white/90">
              {project.areaRange}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <BathroomIcon className="size-5 text-white/70" />
            <span className="font-manrope font-medium text-sm text-white/90">
              {project.bathroomsRange} banheiros
            </span>
          </div>
          <div className="flex items-center gap-2">
            <ParkingIcon className="size-5 text-white/70" />
            <span className="font-manrope font-medium text-sm text-white/90">
              {project.parkingRange} vagas
            </span>
          </div>
        </div>

        {/* Price */}
        <div>
          <span className="font-manrope font-semibold text-sm text-white/70 block mb-0.5">
            A partir de
          </span>
          <span className="font-manrope font-bold text-3xl sm:text-4xl text-white tracking-tight">
            {/* Sem preço numérico → "Sob consulta" (pedido Nathalia 17/08). */}
            {hasPriceValue(project.startingPrice)
              ? project.startingPrice
              : ON_REQUEST}
          </span>
        </div>
      </div>
    </div>
  )
}
