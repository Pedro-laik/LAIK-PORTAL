import type { IPropertyFilter } from '@/domain/models'
import { getTenantConfig } from '@/infra/config/tenant'

/**
 * Abas da home (seção "Nossa seleção" / destaques). O corte muda por tenant:
 *
 * - Abyara usa estágio da obra, nas 4 fatias:
 *   Breve Lançamento / Lançamentos / Em obras / Prontos.
 * - Laik junta as três primeiras em "Lançamentos" e fica com 2 abas.
 * - Prontos usa finalidade: Venda / Locação.
 */
export interface HomeTab {
  label: string
  /** Filtro aplicado no fetchProperties ao ativar esta aba. */
  filter: Pick<IPropertyFilter, 'category' | 'purpose' | 'stage'>
  /** Query string do link "Ver todos" (/busca?<query>). */
  query: string
}

// Corte por ESTÁGIO da obra (pedido do time 10/ago): antes eram só duas abas
// (Lançamentos/Prontos) e o cliente não conseguia achar o que está "Em obras"
// nem o "Breve Lançamento". Mesma ordem do badge e da ordenação da vitrine.
const LANCAMENTOS_TABS: HomeTab[] = [
  {
    label: 'Breve Lançamento',
    filter: { stage: 'breve' },
    query: 'stage=breve',
  },
  {
    label: 'Lançamentos',
    filter: { stage: 'lancamento' },
    query: 'stage=lancamento',
  },
  { label: 'Em obras', filter: { stage: 'obras' }, query: 'stage=obras' },
  { label: 'Prontos', filter: { stage: 'pronto' }, query: 'stage=pronto' },
]

// Portal Laik: só Lançamentos e Prontos. "Em obras" e "Breve Lançamento" entram
// em Lançamentos — pedido do Ygor em 24/08/2026: "fica mais fácil deles
// entenderem". A ordenação interna não muda (stageRank continua pondo breve
// antes de lançamento antes de obras), só o rótulo é um só.
const LAIK_TABS: HomeTab[] = [
  {
    label: 'Lançamentos',
    filter: { stage: ['breve', 'lancamento', 'obras'] },
    query: 'stage=breve,lancamento,obras',
  },
  { label: 'Prontos', filter: { stage: 'pronto' }, query: 'stage=pronto' },
]

const PRONTOS_TABS: HomeTab[] = [
  { label: 'Venda', filter: { purpose: 'comprar' }, query: 'purpose=comprar' },
  { label: 'Locação', filter: { purpose: 'alugar' }, query: 'purpose=alugar' },
]

/** Abas do tenant ativo. */
export function homeTabs(): HomeTab[] {
  const { tenant } = getTenantConfig()
  if (tenant === 'prontos') return PRONTOS_TABS
  if (tenant === 'laik') return LAIK_TABS
  return LANCAMENTOS_TABS
}
