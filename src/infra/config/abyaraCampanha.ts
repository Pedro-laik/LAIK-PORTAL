/**
 * Empreendimentos que estão EM CAMPANHA — os que têm roleta cadastrada no
 * Sigavi (`REFERENCIA_MAP` do SDR_LAIK). São eles que devem aparecer primeiro
 * na vitrine: pedido do time (10/ago/2026) — "precisa ser destaque os que tem
 * nas campanhas, até pq nem roleta tem".
 *
 * Sem isso a vitrine seguia a ordem da planilha, e como a carteira tem 11
 * "Nurban" seguidos (nenhum com roleta), eles dominavam as primeiras posições.
 *
 * ⚠️ LISTA ESPELHADA À MÃO do REFERENCIA_MAP (SDR_LAIK/src/services/
 * sigaviService.js) em 10/ago/2026 — 30 de 107 empreendimentos da carteira.
 * Marketing adiciona campanha lá, não aqui, então isto DESATUALIZA: quando um
 * produto novo entrar em campanha e não subir na vitrine, é aqui que falta.
 * Correção definitiva = o SDR expor a lista por endpoint e o site consumir
 * (some com a duplicação); enquanto não existir, atualizar esta lista.
 */
const CAMPANHA_SLUGS = new Set([
  'boulevard-praca-da-arvore',
  'rbs-700',
  'bem-viver-angelica',
  'cora-pinheiros',
  'tie-aclimacao',
  'vp-moema',
  'arvo',
  'viva-benx-klabin',
  'arte-paulista',
  'bem-viver-albuerque-lins',
  'nik-frei-caneca',
  'tons-klabin',
  'place-klabin',
  'join-vila-mariana',
  'brooklin-noventa-stay',
  'pintassilgo-336',
  'studios-paraiso-by-lindenberg',
  'sarutaia-45',
  'jota-lindenberg',
  'vogel-moema',
  'sublime-jardins',
  'brooklin-noventa-living',
  'medwell-centro-medico',
  'quintessence-campo-belo',
  'parque-global-v3rso',
  'lindenberg-reserva-paraiso',
  'parque-global-pgr',
  'edificio-maam',
  'ibirapuera-park-houses',
  'parque-global-imperial',
])

/** O empreendimento está em campanha (tem roleta no Sigavi)? `id` = slug do nome. */
export function emCampanha(p: { id?: string }): boolean {
  return !!p.id && CAMPANHA_SLUGS.has(p.id)
}

/** 0 = em campanha (vem antes), 1 = sem campanha. Usado como chave de ordenação. */
export function campanhaRank(p: { id?: string }): number {
  return emCampanha(p) ? 0 : 1
}
