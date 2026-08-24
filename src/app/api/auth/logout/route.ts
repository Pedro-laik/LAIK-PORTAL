import { SESSION_COOKIE } from '@/infra/auth/session'
import { NextResponse } from 'next/server'

export async function POST() {
  const domain = process.env.COOKIE_DOMAIN || undefined

  const res = NextResponse.json({ ok: true })
  res.cookies.set(SESSION_COOKIE, '', {
    path: '/',
    maxAge: 0,
    domain,
  })
  return res
}
