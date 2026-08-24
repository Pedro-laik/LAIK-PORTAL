'use client'

import { getTenantConfig } from '@/infra/config/tenant'
import { FilterDropdownCard } from '@/presentation/components/FilterDropdownCard'
import { PRICE_MAP, PRICE_OPTIONS } from '@/presentation/config/priceRanges'
import {
  INTEREST_OPTIONS,
  PURPOSE_FILTER_ENABLED,
  PURPOSE_OPTIONS,
  categoryParamFor,
} from '@/presentation/config/searchInterest'
import { useNeighborhoods } from '@/presentation/hooks/useNeighborhoods'
import {
  ChevronDown20Regular,
  Options20Regular,
  Search20Regular,
} from '@fluentui/react-icons'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import {
  EMPTY_MORE_FILTERS,
  MoreFiltersDropdown,
  type MoreFiltersValue,
  countMoreFilters,
} from './MoreFiltersDropdown'

// "Interesse" (estágio) e "Tipo" (intenção): opções em presentation/config/
// searchInterest.ts. "Breve lançamento", "Em obras", "Moradia" e "Investimento"
// aparecem mas ainda não filtram — critério na reunião Abyara de 05/08/2026.
const INTERESSE_OPTIONS = INTEREST_OPTIONS
const TIPO_OPTIONS = PURPOSE_OPTIONS

// Faixas de preço: fonte única em presentation/config/priceRanges.ts
const PRECO_OPTIONS = PRICE_OPTIONS
const REGION_OPTIONS = [
  { label: 'São Paulo', value: 'sao-paulo' },
  { label: 'ABC Paulista', value: 'abc' },
]

type FilterKey = 'interesse' | 'tipo' | 'preco' | 'regiao' | 'bairro' | 'mais'

interface FilterButtonProps {
  label: string
  value: string
  onClick: () => void
  isOpen: boolean
}

const FilterButton = ({ label, value, onClick, isOpen }: FilterButtonProps) => (
  <button
    type="button"
    onClick={onClick}
    className={`flex items-center justify-between gap-2 w-full rounded-xl border bg-white px-4 py-2.5 hover:border-[#298ee6] transition-colors ${
      isOpen ? 'border-[#298ee6]' : 'border-[#d8d8d8]'
    }`}
  >
    <div className="flex flex-col items-start min-w-0">
      <span className="text-[11px] font-medium text-[#808080] font-manrope capitalize">
        {label}
      </span>
      <span className="text-[15px] font-semibold text-[#1a1a1a] font-manrope truncate">
        {value}
      </span>
    </div>
    <ChevronDown20Regular
      className={`w-5 h-5 text-[#808080] flex-shrink-0 transition-transform ${
        isOpen ? 'rotate-180' : ''
      }`}
    />
  </button>
)

export const HeroSection = () => {
  const router = useRouter()
  const { tenant, institutional } = getTenantConfig()
  const ehProntos = tenant === 'prontos'
  // Imagem e textos do hero são do TENANT (ver TenantInstitutional): antes a
  // imagem e a headline da Abyara estavam fixas aqui, então todo tenant novo
  // subia anunciando "30 anos" de uma história que não é dele.
  const heroImage = institutional.heroImage
  // Bairros do catálogo real (não mais lista fixa) — ver useNeighborhoods.
  const { options: BAIRRO_OPTIONS } = useNeighborhoods()
  const [openFilter, setOpenFilter] = useState<FilterKey | null>(null)

  const [interesse, setInteresse] = useState<string[]>([])
  const [tipo, setTipo] = useState<string[]>([])
  const [preco, setPreco] = useState<string[]>([])
  const [regiao, setRegiao] = useState<string[]>([])
  const [bairro, setBairro] = useState<string[]>([])
  const [mais, setMais] = useState<MoreFiltersValue>(EMPTY_MORE_FILTERS)

  const [tempInteresse, setTempInteresse] = useState<string[]>([])
  const [tempTipo, setTempTipo] = useState<string[]>([])
  const [tempPreco, setTempPreco] = useState<string[]>([])
  const [tempRegiao, setTempRegiao] = useState<string[]>([])
  const [tempBairro, setTempBairro] = useState<string[]>([])

  const toggleFilter = (key: FilterKey) => {
    if (openFilter === key) {
      setOpenFilter(null)
    } else {
      if (key === 'interesse') setTempInteresse([...interesse])
      if (key === 'tipo') setTempTipo([...tipo])
      if (key === 'preco') setTempPreco([...preco])
      if (key === 'regiao') setTempRegiao([...regiao])
      if (key === 'bairro') setTempBairro([...bairro])
      setOpenFilter(key)
    }
  }

  const toggleOption = (
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    value: string,
  ) => {
    setter((prev) =>
      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value],
    )
  }

  const getDisplayValue = (
    selected: string[],
    options: { value: string; label: string }[],
    placeholder: string,
  ) => {
    if (selected.length === 0) return placeholder
    if (selected.length === 1) {
      return options.find((o) => o.value === selected[0])?.label ?? placeholder
    }
    return `${selected.length} selecionados`
  }

  const handleSearch = () => {
    const params = new URLSearchParams()
    // Interesse → `category`. Opção pendente de critério (breve/obras) devolve
    // null e sai da query: o filtro fica visível sem puxar imóveis, como o Ygor
    // pediu até a reunião de 05/08. Ver presentation/config/searchInterest.ts.
    const category = categoryParamFor(interesse[0])
    if (category) params.set('category', category)
    // Tipo (Moradia/Investimento) ainda não filtra — falta o critério da Abyara.
    if (tipo.length > 0 && PURPOSE_FILTER_ENABLED)
      params.set('purposeUse', tipo[0])
    if (preco.length > 0) {
      const range = PRICE_MAP[preco[0]]
      if (range?.min) params.set('minPrice', String(range.min))
      if (range?.max) params.set('maxPrice', String(range.max))
    }
    if (tenant === 'prontos' && regiao.length > 0)
      params.set('region', regiao[0])
    if (bairro.length > 0) params.set('neighborhood', bairro[0])
    // Mais filtros: empreendimento, dormitórios, área e vagas.
    // O empreendimento vai como `q`: a busca por texto do gateway já casa com o
    // título do produto, então não precisa de filtro novo na cadeia.
    if (mais.projeto) params.set('q', mais.projeto)
    if (mais.quartos) params.set('bedrooms', mais.quartos)
    if (mais.vagas) params.set('parking', mais.vagas)
    if (mais.minArea != null) params.set('minArea', String(mais.minArea))
    if (mais.maxArea != null) params.set('maxArea', String(mais.maxArea))
    const qs = params.toString()
    router.push(qs ? `/busca?${qs}` : '/busca')
  }

  // Header mais alto (pedido Abyara: seguir o Figma, que não é a faixa estreita
  // de antes). Proporção 12:5 (2.4:1) no desktop; o object-cover corta um pouco
  // as laterais da foto do time — trade-off aceito pra ganhar altura.
  return (
    <section className="relative isolate z-20 w-full -mt-16 lg:-mt-[72px] min-h-[520px] lg:min-h-0 lg:aspect-[12/5] lg:max-h-[760px] flex items-end">
      {/* Camada de mídia — os cantos arredondados são clipados AQUI, num wrapper
          próprio, e NÃO na <section>. Antes o overflow-hidden da section cortava os
          dropdowns do filtro, que abrem pra baixo (a barra fica no rodapé do hero,
          items-end) e estouravam o limite → só aparecia o cabeçalho do painel.
          z-20 na section faz o hero pintar acima da seção seguinte (z-0), pro
          dropdown aparecer sobre os cards; fica abaixo do header (z-40). */}
      <div className="absolute inset-0 z-0 overflow-hidden rounded-b-[28px]">
        <Image
          src={heroImage}
          alt="Imóvel de luxo"
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        {/* Escurecimento p/ legibilidade do texto branco + contraste do header */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/40" />
      </div>

      {/* Conteúdo sobre a imagem */}
      <div className="relative z-10 w-full px-4 sm:px-6 lg:px-10 pb-10 pt-28 lg:pt-32">
        <div className="max-w-[1440px] mx-auto">
          {/* Texto do tenant (institutional.hero*). No Abyara é o oficial de
              10/ago/2026: a chamada anterior era "Ajudando você a realizar o sonho
              da casa própria" — desalinhada com o público, que é alto padrão e
              investidor. Aquela frase servia pra construtora de econômico. */}
          <h1 className="font-manrope text-3xl sm:text-4xl lg:text-[52px] font-bold text-white leading-tight mb-2 drop-shadow-sm">
            {institutional.heroHeadline}
          </h1>
          <p className="font-manrope text-base sm:text-lg text-white/90 font-medium mb-6">
            {institutional.heroSubheadline}
          </p>

          {/* Filter bar — card translúcido sobre a imagem (modelo pág.2).
              Ordem (pedido Abyara): Interesse · Tipo · Preço · Bairro · Mais filtros. */}
          <div className="rounded-[20px] bg-white/15 backdrop-blur-md p-2 sm:p-2.5 border border-white/25">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
              {/* Interesse (Lançamento vs Pronto) — NÃO aparece no Prontos:
                  lá tudo é pronto, então o filtro não separa nada e só ocupava
                  espaço, quebrando a linha de filtros no mobile (pedido Ygor
                  09/08/2026: "só remover o interesse que já resolve, ele não faz
                  sentido para prontos"). No Abyara ele filtra de verdade. */}
              {!ehProntos && (
                <div className="relative sm:flex-1">
                  <FilterButton
                    label="Interesse"
                    value={getDisplayValue(
                      interesse,
                      INTERESSE_OPTIONS,
                      'Selecionar...',
                    )}
                    onClick={() => toggleFilter('interesse')}
                    isOpen={openFilter === 'interesse'}
                  />
                  <FilterDropdownCard
                    title="Interesse"
                    options={INTERESSE_OPTIONS}
                    selected={tempInteresse}
                    isOpen={openFilter === 'interesse'}
                    onClose={() => setOpenFilter(null)}
                    onSelect={(v) => toggleOption(setTempInteresse, v)}
                    onClear={() => setTempInteresse([])}
                    onApply={() => {
                      setInteresse([...tempInteresse])
                      setOpenFilter(null)
                    }}
                  />
                </div>
              )}

              {/* Tipo (Residencial/Comercial) — full width on mobile */}
              <div className="relative sm:flex-1">
                <FilterButton
                  label="Tipo"
                  value={getDisplayValue(tipo, TIPO_OPTIONS, 'Selecionar...')}
                  onClick={() => toggleFilter('tipo')}
                  isOpen={openFilter === 'tipo'}
                />
                <FilterDropdownCard
                  title="Tipo"
                  options={TIPO_OPTIONS}
                  selected={tempTipo}
                  isOpen={openFilter === 'tipo'}
                  onClose={() => setOpenFilter(null)}
                  onSelect={(v) => toggleOption(setTempTipo, v)}
                  onClear={() => setTempTipo([])}
                  onApply={() => {
                    setTipo([...tempTipo])
                    setOpenFilter(null)
                  }}
                />
              </div>

              {/* Preço + Região + Bairro.
                  No celular vão 2 POR LINHA, quebrando pra baixo. Antes era uma
                  linha só: no Prontos entrou o "Região" aqui e viraram 3 campos
                  lado a lado, então o Bairro era empurrado pra fora da tela
                  (print do Ygor, 09/08/2026). `flex-wrap` + base de ~50% resolve
                  pros dois tenants — o Abyara tem 2 campos e segue lado a lado.
                  Em telas ≥sm o `sm:contents` dissolve este wrapper e todos os
                  campos voltam pra linha única de filtros. */}
              <div className="flex flex-wrap gap-3 sm:contents">
                <div className="relative flex-1 basis-[calc(50%-0.375rem)] sm:basis-auto sm:flex-1">
                  <FilterButton
                    label="Preço"
                    value={getDisplayValue(
                      preco,
                      PRECO_OPTIONS,
                      'Selecionar...',
                    )}
                    onClick={() => toggleFilter('preco')}
                    isOpen={openFilter === 'preco'}
                  />
                  <FilterDropdownCard
                    title="Preço"
                    options={PRECO_OPTIONS}
                    selected={tempPreco}
                    isOpen={openFilter === 'preco'}
                    onClose={() => setOpenFilter(null)}
                    onSelect={(v) => toggleOption(setTempPreco, v)}
                    onClear={() => setTempPreco([])}
                    onApply={() => {
                      setPreco([...tempPreco])
                      setOpenFilter(null)
                    }}
                  />
                </div>

                {tenant === 'prontos' && (
                  <div className="relative flex-1 basis-[calc(50%-0.375rem)] sm:basis-auto sm:flex-1">
                    <FilterButton
                      label="Região"
                      value={getDisplayValue(
                        regiao,
                        REGION_OPTIONS,
                        'Selecionar...',
                      )}
                      onClick={() => toggleFilter('regiao')}
                      isOpen={openFilter === 'regiao'}
                    />
                    <FilterDropdownCard
                      title="Região"
                      options={REGION_OPTIONS}
                      selected={tempRegiao}
                      isOpen={openFilter === 'regiao'}
                      onClose={() => setOpenFilter(null)}
                      onSelect={(v) => setTempRegiao([v])}
                      onClear={() => setTempRegiao([])}
                      onApply={() => {
                        setRegiao([...tempRegiao])
                        setOpenFilter(null)
                      }}
                    />
                  </div>
                )}

                <div className="relative flex-1 basis-[calc(50%-0.375rem)] sm:basis-auto sm:flex-1">
                  <FilterButton
                    label="Bairro"
                    value={getDisplayValue(
                      bairro,
                      BAIRRO_OPTIONS,
                      'Selecionar...',
                    )}
                    onClick={() => toggleFilter('bairro')}
                    isOpen={openFilter === 'bairro'}
                  />
                  <FilterDropdownCard
                    title="Bairro"
                    options={BAIRRO_OPTIONS}
                    selected={tempBairro}
                    isOpen={openFilter === 'bairro'}
                    onClose={() => setOpenFilter(null)}
                    onSelect={(v) => toggleOption(setTempBairro, v)}
                    onClear={() => setTempBairro([])}
                    onApply={() => {
                      setBairro([...tempBairro])
                      setOpenFilter(null)
                    }}
                  />
                </div>
              </div>

              {/* Mais filtros (dormitórios, área, vagas) + Buscar */}
              <div className="flex gap-3 sm:contents">
                <div className="relative flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleFilter('mais')}
                    className={`flex items-center justify-center gap-2 h-full w-full sm:w-auto rounded-xl border bg-white px-4 py-2.5 hover:border-[#298ee6] transition-colors ${
                      openFilter === 'mais'
                        ? 'border-[#298ee6]'
                        : 'border-[#d8d8d8]'
                    }`}
                    aria-label="Mais filtros"
                  >
                    <Options20Regular className="w-5 h-5 text-[#595959]" />
                    <span className="text-[15px] font-semibold text-[#1a1a1a] font-manrope whitespace-nowrap">
                      Filtros
                    </span>
                    {countMoreFilters(mais) > 0 && (
                      <span className="min-w-[20px] h-[20px] flex items-center justify-center rounded-full bg-[#298ee6] text-white text-[10px] font-bold px-1">
                        {countMoreFilters(mais)}
                      </span>
                    )}
                  </button>
                  <MoreFiltersDropdown
                    isOpen={openFilter === 'mais'}
                    value={mais}
                    onClose={() => setOpenFilter(null)}
                    onApply={(v) => {
                      setMais(v)
                      setOpenFilter(null)
                    }}
                  />
                </div>

                {/* Buscar */}
                <button
                  type="button"
                  onClick={handleSearch}
                  className="flex-1 sm:flex-initial sm:flex-shrink-0 bg-[#298ee6] hover:bg-[#2180d0] text-white font-semibold font-manrope px-8 py-2.5 rounded-xl flex items-center justify-center gap-2 transition-colors text-[15px] whitespace-nowrap sm:self-stretch"
                >
                  <Search20Regular className="w-5 h-5" />
                  Buscar
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
