import crypto from 'node:crypto'

/**
 * OTP stateless via cookie httpOnly ASSINADO (HMAC) — NÃO usa banco.
 *
 * Por quê: o usuário do Mongo do site é SÓ LEITURA (lê as fotos do ABY-SITE), então
 * gravar o código numa coleção falhava (AtlasError) e o login dava sempre "código
 * expirado". Assinar o código num cookie resolve sem precisar de escrita no Mongo,
 * funciona entre instâncias do Cloud Run e mantém o menor privilégio no banco.
 *
 * Segurança: o código NUNCA vai no cookie em claro — só o HMAC de (payload + código).
 * Só quem sabe o código (recebido no WhatsApp) consegue produzir uma verificação
 * que bate. Uso único: a rota de verify limpa o cookie no sucesso. Janela de 5 min.
 *
 * `AUTH_SECRET` (mesmo segredo da sessão) é obrigatório em produção; o default é dev.
 */
const SECRET = process.env.AUTH_SECRET || 'dev-insecure-secret-change-me'

export const OTP_COOKIE = 'abyara_otp'
export const OTP_MAX_AGE_SECONDS = 300 // 5 minutos

function sign(payload: string): string {
  return crypto.createHmac('sha256', SECRET).update(payload).digest('base64url')
}

/**
 * Cria o token do OTP. O código entra apenas na assinatura (binda a phone+exp),
 * então o cookie não revela o código.
 */
export function createOtpToken(phone: string, code: string): string {
  const payload = Buffer.from(
    JSON.stringify({ phone, exp: Date.now() + OTP_MAX_AGE_SECONDS * 1000 }),
  ).toString('base64url')
  return `${payload}.${sign(`${payload}.${code}`)}`
}

/** Valida o token contra o telefone e o código informados. */
export function verifyOtpToken(
  token: string | undefined | null,
  phone: string,
  code: string,
): boolean {
  if (!token || !code) return false
  const [payload, sig] = token.split('.')
  if (!payload || !sig) return false
  // Comparação em tempo constante evita timing attack na assinatura.
  const expected = sign(`${payload}.${code}`)
  const a = Buffer.from(sig)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString())
    if (typeof data.exp !== 'number' || data.exp < Date.now()) return false
    return String(data.phone) === phone
  } catch {
    return false
  }
}
