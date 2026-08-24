import crypto from 'node:crypto'

/**
 * Sessão via cookie httpOnly ASSINADO (HMAC). Não guarda nada em banco — o
 * servidor só valida a assinatura. É a "sessão de verdade" que substitui o flag
 * de localStorage (falsificável). Hoje o app ainda lê o flag pra UI; este cookie
 * fica pronto pra quando o login liberar dado real por usuário (leads, perfil).
 *
 * `AUTH_SECRET` é obrigatório em produção (o default abaixo é só p/ dev).
 */
const SECRET = process.env.AUTH_SECRET || 'dev-insecure-secret-change-me'
const COOKIE_NAME = 'abyara_session'
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30 // 30 dias

export const SESSION_COOKIE = COOKIE_NAME
export const SESSION_MAX_AGE = MAX_AGE_SECONDS

function sign(payload: string): string {
  return crypto.createHmac('sha256', SECRET).update(payload).digest('base64url')
}

export function createSessionToken(phone: string): string {
  const payload = Buffer.from(
    JSON.stringify({ phone, exp: Date.now() + MAX_AGE_SECONDS * 1000 }),
  ).toString('base64url')
  return `${payload}.${sign(payload)}`
}

export function verifySessionToken(
  token?: string | null,
): { phone: string } | null {
  if (!token) return null
  const [payload, sig] = token.split('.')
  if (!payload || !sig) return null
  // Comparação em tempo constante evita timing attack na assinatura.
  const expected = sign(payload)
  const a = Buffer.from(sig)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString())
    if (typeof data.exp !== 'number' || data.exp < Date.now()) return null
    return { phone: String(data.phone) }
  } catch {
    return null
  }
}
