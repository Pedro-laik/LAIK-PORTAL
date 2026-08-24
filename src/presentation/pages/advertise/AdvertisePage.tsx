'use client'

import { getTenantConfig } from '@/infra/config/tenant'
import { MainLayout } from '@/presentation/layouts/MainLayout'
import {
  ChevronLeft20Regular,
  ChevronRight12Regular,
  Search20Regular,
} from '@fluentui/react-icons'
import Link from 'next/link'
import { useState } from 'react'
import { toast } from 'react-toastify'

/* ── Types ── */
type Step = 'form' | 'results'
type PropertyType =
  | 'apartamento'
  | 'casa'
  | 'cobertura'
  | 'terreno'
  | 'comercial'
  | 'rural'
type Purpose = 'venda' | 'locacao'

interface FormData {
  propertyType: PropertyType | ''
  purposes: Purpose[]
  salePrice: string
  rentPrice: string
  address: string
  city: string
}

/* ── Options ── */
const TYPE_OPTIONS: { label: string; value: PropertyType }[] = [
  { label: 'Apartamento', value: 'apartamento' },
  { label: 'Casa', value: 'casa' },
  { label: 'Cobertura', value: 'cobertura' },
  { label: 'Terreno', value: 'terreno' },
  { label: 'Comercial', value: 'comercial' },
  { label: 'Rural', value: 'rural' },
]

const PURPOSE_OPTIONS: { label: string; value: Purpose }[] = [
  { label: 'Venda', value: 'venda' },
  { label: 'Locacao', value: 'locacao' },
]

/* ── Pill component ── */
const Pill = ({
  label,
  selected,
  onClick,
}: { label: string; selected: boolean; onClick: () => void }) => (
  <button
    type="button"
    onClick={onClick}
    className={`px-5 py-2.5 rounded-xl text-sm font-manrope font-medium transition-all border ${
      selected
        ? 'border-[#298ee6] bg-[#f0f7ff] text-[#298ee6]'
        : 'border-[#d8d8d8] text-[#595959] hover:border-[#298ee6]'
    }`}
  >
    {label}
  </button>
)

const TYPE_LABEL: Record<PropertyType, string> = {
  apartamento: 'Apartamento',
  casa: 'Casa',
  cobertura: 'Cobertura',
  terreno: 'Terreno',
  comercial: 'Imóvel comercial',
  rural: 'Imóvel rural',
}

/** Monta a mensagem de WhatsApp com os dados do imóvel que o anunciante preencheu. */
function buildWhatsappMessage(form: FormData): string {
  const tipo = form.propertyType ? TYPE_LABEL[form.propertyType] : 'Imóvel'
  const pretensao = form.purposes
    .map((p) => (p === 'venda' ? 'venda' : 'locação'))
    .join(' e ')
  const valores = [
    form.purposes.includes('venda') && form.salePrice
      ? `Venda: ${form.salePrice}`
      : '',
    form.purposes.includes('locacao') && form.rentPrice
      ? `Locação: ${form.rentPrice}`
      : '',
  ]
    .filter(Boolean)
    .join(' | ')

  return [
    `Olá! Gostaria de anunciar meu imóvel com a ${getTenantConfig().branding.name}.`,
    `Tipo: ${tipo}`,
    pretensao ? `Pretensão: ${pretensao}` : '',
    form.address.trim() ? `Endereço: ${form.address.trim()}` : '',
    valores,
  ]
    .filter(Boolean)
    .join('\n')
}

export function AdvertisePage() {
  const { branding } = getTenantConfig()
  const [step, setStep] = useState<Step>('form')
  const [form, setForm] = useState<FormData>({
    propertyType: '',
    purposes: [],
    salePrice: '',
    rentPrice: '',
    address: '',
    city: '',
  })

  const togglePurpose = (p: Purpose) => {
    setForm((prev) => ({
      ...prev,
      purposes: prev.purposes.includes(p)
        ? prev.purposes.filter((x) => x !== p)
        : [...prev.purposes, p],
    }))
  }

  const canProceed =
    form.propertyType && form.purposes.length > 0 && form.address.trim()

  const handleSearch = () => {
    if (!form.propertyType) {
      toast.error('Selecione o tipo de imóvel.')
      return
    }
    if (form.purposes.length === 0) {
      toast.error('Selecione ao menos uma pretensão (venda ou locação).')
      return
    }
    if (!form.address.trim()) {
      toast.error('Informe o endereço do imóvel.')
      return
    }

    setStep('results')
  }

  const whatsappUrl = branding.whatsapp
    ? `https://wa.me/${branding.whatsapp}?text=${encodeURIComponent(buildWhatsappMessage(form))}`
    : ''

  return (
    <MainLayout>
      <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-6 sm:py-8">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-1.5 mb-6 text-sm font-manrope">
          <Link
            href="/"
            className="text-[#808080] hover:text-[#298ee6] transition-colors"
          >
            Inicio
          </Link>
          <ChevronRight12Regular className="text-[#d8d8d8] size-3" />
          <span className="text-[#1a1a1a] font-medium">
            {step === 'form'
              ? 'Anunciar imóvel'
              : `Falar com a ${getTenantConfig().branding.name}`}
          </span>
        </nav>

        {/* ═══ Step 1: Form ═══ */}
        {step === 'form' && (
          <div className="max-w-[680px] mx-auto">
            <h1 className="font-manrope text-2xl sm:text-3xl font-bold text-[#1a1a1a] mb-2">
              Vender ou alugar seu imovel
            </h1>
            <p className="font-manrope text-sm text-[#808080] mb-8">
              Preencha as informações do seu imóvel e fale com um consultor{' '}
              {getTenantConfig().branding.name}.
            </p>

            {/* Tipo de imovel */}
            <div className="mb-8">
              <h3 className="font-manrope text-base font-bold text-[#1a1a1a] mb-3">
                Qual o tipo de imovel?
              </h3>
              <div className="flex flex-wrap gap-2">
                {TYPE_OPTIONS.map((opt) => (
                  <Pill
                    key={opt.value}
                    label={opt.label}
                    selected={form.propertyType === opt.value}
                    onClick={() =>
                      setForm({ ...form, propertyType: opt.value })
                    }
                  />
                ))}
              </div>
            </div>

            {/* Pretensao */}
            <div className="mb-8">
              <h3 className="font-manrope text-base font-bold text-[#1a1a1a] mb-3">
                Qual a pretensao?
              </h3>
              <p className="font-manrope text-xs text-[#808080] mb-2">
                Voce pode selecionar as duas opcoes
              </p>
              <div className="flex flex-wrap gap-2">
                {PURPOSE_OPTIONS.map((opt) => (
                  <Pill
                    key={opt.value}
                    label={opt.label}
                    selected={form.purposes.includes(opt.value)}
                    onClick={() => togglePurpose(opt.value)}
                  />
                ))}
              </div>
            </div>

            {/* Valores */}
            <div className="mb-8">
              <h3 className="font-manrope text-base font-bold text-[#1a1a1a] mb-3">
                Quais os valores?
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {form.purposes.includes('venda') && (
                  <div className="border border-[#d8d8d8] rounded-xl px-4 py-3 focus-within:border-[#298ee6] transition-colors">
                    <label className="block text-xs text-[#808080] font-manrope mb-0.5">
                      Valor de venda
                    </label>
                    <input
                      type="text"
                      value={form.salePrice}
                      onChange={(e) =>
                        setForm({ ...form, salePrice: e.target.value })
                      }
                      placeholder="R$ 0,00"
                      className="w-full bg-transparent text-base text-[#1a1a1a] font-manrope outline-none"
                    />
                  </div>
                )}
                {form.purposes.includes('locacao') && (
                  <div className="border border-[#d8d8d8] rounded-xl px-4 py-3 focus-within:border-[#298ee6] transition-colors">
                    <label className="block text-xs text-[#808080] font-manrope mb-0.5">
                      Valor de locacao
                    </label>
                    <input
                      type="text"
                      value={form.rentPrice}
                      onChange={(e) =>
                        setForm({ ...form, rentPrice: e.target.value })
                      }
                      placeholder="R$ 0,00/mes"
                      className="w-full bg-transparent text-base text-[#1a1a1a] font-manrope outline-none"
                    />
                  </div>
                )}
                {form.purposes.length === 0 && (
                  <p className="font-manrope text-xs text-[#808080] col-span-2">
                    Selecione a pretensao acima para definir os valores.
                  </p>
                )}
              </div>
            </div>

            {/* Endereco */}
            <div className="mb-8">
              <h3 className="font-manrope text-base font-bold text-[#1a1a1a] mb-3">
                Qual o endereco do imovel?
              </h3>
              <div className="border border-[#d8d8d8] rounded-xl px-4 py-3 focus-within:border-[#298ee6] transition-colors">
                <label className="block text-xs text-[#808080] font-manrope mb-0.5">
                  Endereco completo
                </label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => {
                    setForm({
                      ...form,
                      address: e.target.value,
                      city: 'Sao Paulo',
                    })
                  }}
                  placeholder="Rua, numero, bairro, cidade..."
                  className="w-full bg-transparent text-base text-[#1a1a1a] font-manrope outline-none"
                />
              </div>
            </div>

            {/* Submit */}
            <button
              type="button"
              onClick={handleSearch}
              disabled={!canProceed}
              className="w-full h-14 bg-[#298ee6] hover:bg-[#2180d0] disabled:opacity-40 disabled:cursor-not-allowed text-white font-manrope font-semibold text-base rounded-2xl transition-colors flex items-center justify-center gap-2"
            >
              <Search20Regular className="w-5 h-5" />
              Continuar
            </button>
          </div>
        )}

        {/* ═══ Step 2: Results ═══ */}
        {step === 'results' && (
          <div className="max-w-[780px] mx-auto">
            {/* Back */}
            <button
              type="button"
              onClick={() => setStep('form')}
              className="flex items-center gap-1.5 text-[#298ee6] font-manrope text-sm font-semibold hover:underline mb-6"
            >
              <ChevronLeft20Regular className="w-5 h-5" />
              Voltar para formulario
            </button>

            <div className="rounded-2xl border border-[#f2f2f2] bg-white p-8 flex flex-col items-center text-center">
              <div className="w-16 h-16 rounded-full bg-[#25D366]/10 flex items-center justify-center mb-5">
                <svg
                  width="30"
                  height="30"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden
                >
                  <path
                    d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"
                    fill="#25D366"
                  />
                  <path
                    d="M12 2C6.477 2 2 6.477 2 12c0 1.89.525 3.66 1.438 5.168L2 22l4.978-1.304A9.956 9.956 0 0 0 12 22c5.523 0 10-4.477 10-10S17.523 2 12 2zm0 18a7.952 7.952 0 0 1-4.073-1.117l-.292-.173-3.027.793.807-2.952-.19-.303A7.96 7.96 0 0 1 4 12c0-4.411 3.589-8 8-8s8 3.589 8 8-3.589 8-8 8z"
                    fill="#25D366"
                  />
                </svg>
              </div>
              <h1 className="font-manrope text-2xl sm:text-3xl font-bold text-[#1a1a1a] mb-2">
                Quase lá!
              </h1>
              <p className="font-manrope text-sm text-[#595959] leading-relaxed max-w-[420px] mb-6">
                Recebemos os dados do seu imóvel. Fale agora com um consultor{' '}
                {getTenantConfig().branding.name} pelo WhatsApp — a mensagem já
                vai preenchida com as informações que você preencheu.
              </p>
              {whatsappUrl ? (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1fb959] text-white font-manrope font-bold text-base px-8 py-3.5 rounded-2xl transition-colors"
                >
                  Falar no WhatsApp
                </a>
              ) : (
                <p className="font-manrope text-sm text-[#808080]">
                  Entre em contato pelos canais oficiais na pagina de Contato.
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  )
}
