'use client'

import { defaultAssistantIdentity } from '@/presentation/config/assistant'
import { Sparkle20Filled } from '@fluentui/react-icons'

/**
 * "Ideias de busca" — chips que abrem a Gaby já com a pergunta pronta (dispara o
 * evento global `open-gaby`, ouvido pelo LyaFloatingBar). Mostra ao usuário que
 * dá pra buscar em linguagem natural (metrô, faixa de preço, prontos, etc.).
 */
const IDEAS = [
  'Empreendimentos perto do metrô Vila Mariana',
  'Studios prontos na Santa Cecília',
  '2 quartos até R$ 1 milhão em Moema',
  'Lançamentos em Pinheiros',
  'Perto da estação Faria Lima',
  'Apartamentos com varanda gourmet',
]

export const SearchIdeas = () => {
  const { name: assistantName } = defaultAssistantIdentity()
  const ask = (q: string) =>
    window.dispatchEvent(new CustomEvent('open-gaby', { detail: q }))

  return (
    <section className="w-full px-4 sm:px-6 lg:px-10 py-6">
      <div className="max-w-[1440px] mx-auto">
        <div className="flex items-center gap-2 mb-3">
          <Sparkle20Filled className="w-5 h-5 text-[#298ee6]" />
          <h2 className="font-manrope text-sm font-semibold text-[#595959]">
            Ideias pra perguntar à {assistantName}
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {IDEAS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => ask(q)}
              className="rounded-full border border-[#d8d8d8] bg-white hover:border-[#298ee6] hover:text-[#298ee6] px-4 py-2 text-sm text-[#1a1a1a] font-manrope transition-colors"
            >
              {q}
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
