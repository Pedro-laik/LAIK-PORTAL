import {
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  createSessionToken,
} from '@/infra/auth/session'
import { OTP_COOKIE, verifyOtpToken } from '@/infra/auth/otpToken'
import { type NextRequest, NextResponse } from 'next/server'

/**
 * POST /api/auth/verify-otp  { phone, code }
 * Valida o código contra o cookie assinado do send-otp. Se ok, limpa o cookie do
 * OTP (uso único), seta o cookie httpOnly assinado de sessão e responde ok — o
 * front então marca o estado logado da UI.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const digits = String(body?.phone || '').replace(/\D/g, '')
    const code = String(body?.code || '').replace(/\D/g, '')

    const token = request.cookies.get(OTP_COOKIE)?.value
    const ok = verifyOtpToken(token, digits, code)
    if (!ok) {
      return NextResponse.json(
        { error: 'Código inválido ou expirado.' },
        { status: 401 },
      )
    }

    const domain = process.env.COOKIE_DOMAIN || undefined

    const res = NextResponse.json({ ok: true })
    // Uso único: invalida o OTP no sucesso.
    res.cookies.set(OTP_COOKIE, '', { path: '/', maxAge: 0, domain })
    res.cookies.set(SESSION_COOKIE, createSessionToken(digits), {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: SESSION_MAX_AGE,
      domain,
    })
    return res
  } catch (error) {
    console.error('[api/auth/verify-otp]', error)
    return NextResponse.json(
      { error: 'Não foi possível validar o código.' },
      { status: 500 },
    )
  }
}
