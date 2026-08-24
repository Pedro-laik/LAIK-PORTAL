import Link from 'next/link'
import { BedroomIcon, AreaIcon, BathroomIcon, ParkingIcon } from '@/presentation/components/icons/PropertyIcons'
import { PropertyImage } from '@/presentation/components/PropertyImage'
import { ON_REQUEST, hasPriceValue } from '@/presentation/utils/priceLabel'
import type { IProject } from '@/domain/models/project'

interface ProjectCardProps {
  project: IProject
}

export const ProjectCard = ({ project }: ProjectCardProps) => {
  return (
    <Link href={`/projeto/${project.id}`} className="flex flex-col cursor-pointer group h-full">
      {/* Single card — image fills entire height, all info overlaid */}
      <div className="relative rounded-2xl overflow-hidden flex-1 min-h-0">
        {/* Background image — fills entire card. PropertyImage (next/image), NÃO
            <img> cru: a foto original do R2 chega a 2,7MB; otimizada pro card cai
            pra ~60KB. A busca renderiza ~20 cards — era o maior peso da página. */}
        <PropertyImage
          src={project.logoImage}
          title={project.name}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        />
        {/* Dark overlay gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#1a1a1a]/95 via-[#1a1a1a]/60 to-[#1a1a1a]/30" />

        {/* Badges */}
        {project.badges.length > 0 && (
          <div className="absolute top-3 left-3 flex gap-1.5 z-10">
            {project.badges.map((badge) => (
              <span
                key={badge}
                className={`flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium leading-4 ${
                  badge === 'Exclusivo'
                    ? 'bg-[#404040] text-white'
                    : 'bg-[#f2f2f2] text-[#1a1a1a]'
                }`}
              >
                {badge === 'Exclusivo' && (
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                    <circle cx="8" cy="8" r="8" fill="#D4A843"/>
                    <path d="M4.5 8.5L6.5 10.5L11.5 5.5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                )}
                {badge}
              </span>
            ))}
          </div>
        )}

        {/* Content overlaid at bottom */}
        <div className="absolute inset-0 flex flex-col items-start justify-end p-5 z-10">
          {/* Project name — serif font, large */}
          <h3 className="font-serif text-[28px] leading-tight font-bold text-white tracking-wide italic mb-0.5">
            {project.name}
          </h3>
          <p className="font-manrope font-bold text-sm text-white/90 mb-4">
            {project.subtitle}
          </p>

          {/* Specs row */}
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 mb-4 w-full">
            <div className="flex items-center gap-1.5">
              <BedroomIcon className="size-3.5 text-white/70" />
              <span className="font-manrope font-medium text-xs text-white/80">
                {project.bedroomsRange}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <AreaIcon className="size-3.5 text-white/70" />
              <span className="font-manrope font-medium text-xs text-white/80">
                {project.areaRange}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <BathroomIcon className="size-3.5 text-white/70" />
              <span className="font-manrope font-medium text-xs text-white/80">
                {project.bathroomsRange}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <ParkingIcon className="size-3.5 text-white/70" />
              <span className="font-manrope font-medium text-xs text-white/80">
                {project.parkingRange}
              </span>
            </div>
          </div>

          {/* Price */}
          <div>
            <span className="font-manrope font-semibold text-xs text-white/70 block">
              A partir de
            </span>
            <span className="font-manrope font-bold text-xl text-white tracking-tight">
              {/* Sem preço numérico (ex.: "Breve Lançamento" sem RI) → "Sob
                  consulta" (pedido Nathalia 17/08). Com preço, mostra o valor. */}
              {hasPriceValue(project.startingPrice)
                ? project.startingPrice
                : ON_REQUEST}
            </span>
          </div>
        </div>
      </div>
    </Link>
  )
}
