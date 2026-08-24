'use client'

/**
 * ✅ NO AR DE NOVO DESDE 07/08/2026 — `src/app/lojas/page.tsx` recriado.
 *
 * Histórico, pra não se repetir: em 06/08 a rota foi REMOVIDA porque as 4 unidades
 * de então (Moema, Brooklin, Alphaville, Tatuapé) vinham do template, com endereços
 * e TELEFONES que não eram da Abyara — a própria página trazia o aviso "endereços e
 * horários ilustrativos". Telefone errado em site de imobiliária manda cliente pra
 * lugar nenhum.
 *
 * O que destravou: o Pedro substituiu a lista pelas 2 unidades REAIS (ABC e
 * Ibirapuera), com e-mails, telefones e link do Maps de verdade, e confirmou os
 * dados em 07/08. O motivo da despublicação deixou de existir.
 *
 * ⚠️ Endereço e telefone aqui são dado que o cliente usa pra se deslocar e ligar:
 * só edite com fonte confirmada pela Abyara. Na dúvida, tirar do ar de novo é mais
 * barato que mandar alguém pro lugar errado.
 */

import { getTenantConfig } from '@/infra/config/tenant'
import { MainLayout } from '@/presentation/layouts/MainLayout'

const LOJAS = [
  {
    id: 1,
    nome: 'Abyara ABC',
    endereco: 'R. das Paineiras, 604',
    cidade: 'Jardim, Santo André - SP',
    contatos: [{ label: 'Telefone', value: '(11) 91508-3621' }],
    mapsUrl:
      'https://www.google.com/maps/search/?api=1&query=R.%20das%20Paineiras%2C%20604%20Jardim%20Santo%20Andr%C3%A9%20SP',
  },
  {
    id: 2,
    nome: 'Abyara Ibirapuera',
    endereco: 'Av. Ibirapuera, 2332 / Torre 1 / 5º Andar / CJ52',
    cidade: 'São Paulo - SP',
    contatos: [
      { label: 'Lançamento', value: 'vendas@abyara.com.br' },
      { label: 'Prontos', value: 'reprint@abyara.com.br' },
      { label: 'Lançamento', value: '(11) 5056-5456' },
      { label: 'Prontos', value: '(11) 5056-5459' },
    ],
    mapsUrl:
      'https://www.google.com/maps/search/?api=1&query=Av.%20Ibirapuera%2C%202332%20S%C3%A3o%20Paulo%20SP',
  },
]

export function LojasPage() {
  const { branding } = getTenantConfig()

  return (
    <MainLayout>
      <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-16">
        <div className="max-w-2xl mb-12">
          <p className="font-manrope text-sm font-semibold uppercase tracking-widest text-[#808080] mb-4">
            Nossa rede
          </p>
          <h1 className="font-manrope text-4xl font-bold text-[#1a1a1a] mb-4">
            Estamos perto de você
          </h1>
          <p className="font-manrope text-base text-[#595959] leading-relaxed">
            A {branding.name} conta com atendimento em São Paulo e no ABC.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-5xl">
          {LOJAS.map((loja) => (
            <article
              key={loja.id}
              className="rounded-2xl border border-[#f2f2f2] bg-white p-8 flex flex-col gap-5 hover:border-[#1B3A6B] hover:shadow-md transition-all"
            >
              {/* Ícone placeholder */}
              <div className="w-12 h-12 rounded-xl bg-[#1B3A6B]/10 flex items-center justify-center">
                <svg
                  className="text-[#1B3A6B]"
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden
                >
                  <path
                    d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"
                    fill="currentColor"
                  />
                </svg>
              </div>

              <div>
                <h3 className="font-manrope text-2xl font-bold text-[#5f7fe8] mb-6">
                  {loja.nome}
                </h3>
                <div className="flex items-start gap-4">
                  <span className="mt-1 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-[#f2f2f2] text-[#cfcfcf]">
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      aria-hidden
                    >
                      <path
                        d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"
                        fill="currentColor"
                      />
                    </svg>
                  </span>
                  <div>
                    <p className="font-manrope text-sm font-semibold text-[#1a1a1a]">
                      {loja.endereco}
                    </p>
                    <p className="font-manrope text-sm text-[#1a1a1a]">
                      {loja.cidade}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-3 border-t border-[#f2f2f2] pt-5">
                {loja.contatos.map((contato) => (
                  <p
                    key={`${contato.label}-${contato.value}`}
                    className="font-manrope text-sm text-[#1a1a1a]"
                  >
                    <span className="font-semibold">{contato.label}: </span>
                    {contato.value.includes('@') ? (
                      <a
                        href={`mailto:${contato.value}`}
                        className="text-[#1B3A6B] hover:underline"
                      >
                        {contato.value}
                      </a>
                    ) : (
                      <span className="text-[#1B3A6B]">{contato.value}</span>
                    )}
                  </p>
                ))}
              </div>

              <div className="mt-auto border-t border-[#f2f2f2] pt-5">
                <a
                  href={loja.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-[#1B3A6B] px-5 font-manrope text-sm font-bold text-white transition-colors hover:bg-[#16305a]"
                >
                  Como chegar
                </a>
              </div>
            </article>
          ))}
        </div>
      </div>
    </MainLayout>
  )
}
