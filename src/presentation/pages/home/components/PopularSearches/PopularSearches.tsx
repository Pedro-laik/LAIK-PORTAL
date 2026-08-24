'use client'

import { getTenantConfig } from '@/infra/config/tenant'
import { siteSections } from '@/infra/config/siteSections'
import { useNeighborhoods } from '@/presentation/hooks/useNeighborhoods'
import Link from 'next/link'

/**
 * "Buscas mais populares" — termos de SEO que induzem tráfego orgânico (pedido
 * Abyara). Não são buscas reais medidas ainda; são frases-âncora que apontam pra
 * uma busca filtrada de verdade (bairro + categoria). Layout igual ao de
 * "Bairros populares", logo abaixo dele.
 *
 * As frases são GERADAS a partir dos bairros que têm imóvel na carteira (pedido
 * Ygor 04/08/2026: "nas buscas populares garantir que reflita imóveis da base").
 * Antes eram 16 frases fixas, e algumas levavam a busca vazia — link morto pro
 * usuário e pro Google.
 *
 * Tenant Prontos: 100% do catálogo é imóvel pronto (sem lançamento) — a frase
 * "Lançamentos em X" não existe aí, então o 2º template vira "para alugar"
 * (purpose=alugar), que é a outra finalidade real do catálogo Prontos.
 */
interface PopularSearch {
  label: string
  href: string
}

/** Quantos bairros (os de maior estoque) entram nas frases. 4 frases por página. */
const TOP_NEIGHBORHOODS = 8

const nb = (n: string) => `/busca?neighborhood=${encodeURIComponent(n)}`
const nbCat = (n: string, cat: 'lancamentos' | 'prontos') =>
  `/busca?neighborhood=${encodeURIComponent(n)}&category=${cat}`
const nbPurpose = (n: string, purpose: 'comprar' | 'alugar') =>
  `/busca?neighborhood=${encodeURIComponent(n)}&purpose=${purpose}`

/** "em Moema" / "no Brooklin" / "na Vila Madalena" — preposição por nome. */
function inNeighborhood(nome: string): string {
  if (
    /^(brooklin|itaim|campo belo|jardim|parque|alto|belém|butantã)/i.test(nome)
  )
    return `no ${nome}`
  if (/^(vila|chácara|consolação|liberdade|conceição|mooca|saúde)/i.test(nome))
    return `na ${nome}`
  if (/^jardins$/i.test(nome)) return 'nos Jardins'
  return `em ${nome}`
}

/**
 * 3 frases por bairro, intercaladas por bairro pra a grade não ficar com 8 "à
 * venda" seguidos. No Abyara (lançamentos): à venda / lançamentos / pronto. No
 * Prontos: à venda / para alugar / pronto — sem "lançamentos" (não existe ali).
 */
function buildSearches(neighborhoods: string[], isProntos: boolean): PopularSearch[] {
  const top = neighborhoods.slice(0, TOP_NEIGHBORHOODS)
  const templates: ((n: string) => PopularSearch)[] = isProntos
    ? [
        (n) => ({ label: `Apartamento à venda ${inNeighborhood(n)}`, href: nb(n) }),
        (n) => ({
          label: `Apartamento para alugar ${inNeighborhood(n)}`,
          href: nbPurpose(n, 'alugar'),
        }),
        (n) => ({
          label: `Imóvel pronto ${inNeighborhood(n)}`,
          href: nbPurpose(n, 'comprar'),
        }),
      ]
    : [
        (n) => ({ label: `Apartamento à venda ${inNeighborhood(n)}`, href: nb(n) }),
        (n) => ({
          label: `Lançamentos ${inNeighborhood(n)}`,
          href: nbCat(n, 'lancamentos'),
        }),
        (n) => ({
          label: `Apartamento pronto ${inNeighborhood(n)}`,
          href: nbCat(n, 'prontos'),
        }),
      ]

  const out: PopularSearch[] = []
  for (const make of templates) {
    for (const n of top) out.push(make(n))
  }
  return out
}

export const PopularSearches = () => {
  const { buscasPopulares } = siteSections
  const { neighborhoods } = useNeighborhoods()
  const searches = buildSearches(neighborhoods, getTenantConfig().tenant === 'prontos')

  if (!buscasPopulares.enabled || searches.length === 0) return null

  return (
    <section className="bg-white max-w-[2000px] mx-auto px-4 sm:px-6 lg:px-8">
      <div className="py-10 border-b border-gray-100 last:border-0">
        <h3 className="text-center font-bold text-2xl leading-8 tracking-[-0.8px] text-[#1a1a1a] font-manrope mb-8">
          {buscasPopulares.title}
        </h3>
        {/* UMA coluna no celular (pedido Ygor 09/08/2026: as frases ficavam
            "compridas" e espremidas). Em 2 colunas num telefone, "Apartamento à
            venda na Vila Nova Conceição" quebrava em 3 linhas e o bloco virava
            um paredão. Com a largura inteira, cada busca ocupa 1-2 linhas.
            2 colunas a partir do tablet, 4 no desktop, como antes. */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-8 gap-y-3 sm:gap-y-4">
          {searches.map((search) => (
            <Link
              key={search.label}
              href={search.href}
              prefetch={false}
              className="text-left text-sm text-gray-600 hover:text-blue-600 hover:underline transition-colors"
            >
              {search.label}
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
