/**
 * Whitelist de admin do portal Abyara — quem vê a opção "Painel" (cadastro de
 * empreendimentos) no menu. Gate de UX/entrada; a ESCRITA no painel já é
 * protegida por senha no server (PAINEL_SENHA), então isto não é a única defesa.
 *
 * ⚠️ Lista parcial — o Pedro vai mandar a lista completa. Por ora só o número
 *    dele (apareceu no login durante os testes: 11945959241). Confirmar/expandir.
 *    Telefones em dígitos; o DDI 55 é opcional (normalizado abaixo).
 */
const ADMIN_PHONES_RAW = [
  '11945959241', // Pedro (confirmar)
  '11914052143', // liberado 2026-07-21
  '11947041401', // liberado 2026-07-21
  '11997121007', // liberado 2026-08-10
  '11989463001', // liberado 2026-08-19
]

/** Normaliza p/ o número nacional (tira não-dígitos e o DDI 55 quando presente). */
function normalizePhone(phone: string): string {
  const d = String(phone || '').replace(/\D/g, '')
  return d.startsWith('55') && d.length > 11 ? d.slice(2) : d
}

const ADMIN_PHONES = new Set(ADMIN_PHONES_RAW.map(normalizePhone))

/** Telefone está na whitelist de admin? */
export function isAdminPhone(phone?: string | null): boolean {
  if (!phone) return false
  return ADMIN_PHONES.has(normalizePhone(phone))
}
