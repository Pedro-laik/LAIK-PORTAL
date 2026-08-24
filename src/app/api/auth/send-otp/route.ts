import { otpDeliveryConfigured, sendOtpWhatsapp } from '@/infra/auth/sendOtp'
import {
  OTP_COOKIE,
  OTP_MAX_AGE_SECONDS,
  createOtpToken,
} from '@/infra/auth/otpToken'
import { type NextRequest, NextResponse } from 'next/server'

/**
 * POST /api/auth/send-otp  { phone }
 * Gera um código de 5 dígitos, envia pelo WhatsApp e devolve o código ASSINADO
 * num cookie httpOnly (5 min) — sem banco (o Mongo do site é só leitura).
 * Em dev sem WhatsApp configurado, devolve o código em `devCode` pra testar.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const digits = String(body?.phone || '').replace(/\D/g, '')
    if (digits.length < 10) {
      return NextResponse.json({ error: 'Telefone inválido.' }, { status: 400 })
    }

    // 5 dígitos (a UI tem 5 campos de código).
    const code = String(Math.floor(10000 + Math.random() * 90000))
    await sendOtpWhatsapp(digits, code)

    const devCode =
      process.env.NODE_ENV !== 'production' && !otpDeliveryConfigured()
        ? code
        : undefined

    const domain = process.env.COOKIE_DOMAIN || undefined

    const res = NextResponse.json({ ok: true, devCode })
    res.cookies.set(OTP_COOKIE, createOtpToken(digits, code), {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: OTP_MAX_AGE_SECONDS,
      domain,
    })
    return res
  } catch (error) {
    console.error('[api/auth/send-otp]', error)
    return NextResponse.json(
      { error: 'Não foi possível enviar o código. Tente novamente.' },
      { status: 500 },
    )
  }
}
