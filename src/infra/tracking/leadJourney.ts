/**
 * Rastreio leve (client-side) da jornada do lead no site, para anexar ao lead
 * que vai pro CRM/Sigavi:
 *  - campanha: capturada dos parâmetros UTM da URL (setados pelo Google Tag
 *    Manager) na primeira visita → vira "site abyara {utm_campaign}".
 *  - jornada: empreendimentos que o usuário abriu (produtos de interesse).
 *
 * Tudo em localStorage; sem PII. Usado por `submitLead` (api.ts) que manda esses
 * campos no POST /api/leads, e a rota os coloca na descrição do lead.
 */

const J_KEY = 'abyara-journey'
const C_KEY = 'abyara-campaign'

export interface LeadContext {
  campaign?: string
  source?: string
  journey: string[]
}

/** Captura utm_* da URL (só grava se houver utm_campaign — i.e., veio de campanha). */
export function captureCampaign(): void {
  if (typeof window === 'undefined') return
  try {
    const p = new URLSearchParams(window.location.search)
    const campaign = p.get('utm_campaign')
    if (!campaign) return
    localStorage.setItem(
      C_KEY,
      JSON.stringify({
        campaign,
        source: p.get('utm_source') || undefined,
        medium: p.get('utm_medium') || undefined,
        at: Date.now(),
      }),
    )
  } catch {
    /* storage indisponível — ignora */
  }
}

/** Registra um empreendimento visto (mais recente primeiro, dedup, teto 15). */
export function trackEmpreendimento(title: string): void {
  if (typeof window === 'undefined' || !title?.trim()) return
  try {
    const cur: string[] = JSON.parse(localStorage.getItem(J_KEY) || '[]')
    const next = [title, ...cur.filter((t) => t !== title)].slice(0, 15)
    localStorage.setItem(J_KEY, JSON.stringify(next))
  } catch {
    /* ignora */
  }
}

/** Contexto p/ anexar ao lead (campanha + jornada). */
export function getLeadContext(): LeadContext {
  if (typeof window === 'undefined') return { journey: [] }
  try {
    const c = JSON.parse(localStorage.getItem(C_KEY) || '{}')
    const j = JSON.parse(localStorage.getItem(J_KEY) || '[]')
    return {
      campaign: typeof c.campaign === 'string' ? c.campaign : undefined,
      source: typeof c.source === 'string' ? c.source : undefined,
      journey: Array.isArray(j) ? j.filter((x) => typeof x === 'string') : [],
    }
  } catch {
    return { journey: [] }
  }
}
