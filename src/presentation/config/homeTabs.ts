import type { IPropertyFilter } from '@/domain/models'
import { getTenantConfig } from '@/infra/config/tenant'

/**
 * Abas da home (seção "Nossa seleção" / destaques). O corte muda por tenant:
 *
 * - Abyara/Lançamentos usa estágio da obra:
 *   Breve Lançamento / Lançamentos / Em obras / Prontos.
 * - Prontos usa finalidade:
 *   Venda / Locação.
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

const PRONTOS_TABS: HomeTab[] = [
  { label: 'Venda', filter: { purpose: 'comprar' }, query: 'purpose=comprar' },
  { label: 'Locação', filter: { purpose: 'alugar' }, query: 'purpose=alugar' },
]

/** Abas do tenant ativo. */
export function homeTabs(): HomeTab[] {
  return getTenantConfig().tenant === 'prontos' ? PRONTOS_TABS : LANCAMENTOS_TABS
}
