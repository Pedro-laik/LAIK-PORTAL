import { NextRequest, NextResponse } from 'next/server'

/**
 * POST /api/contact
 *
 * Form "Entre em contato" do imóvel/empreendimento. NÃO abre WhatsApp: repassa o
 * lead pro SDR_LAIK (/site/lead), que envia pro Sigavi na roleta certa (Site Abyara
 * ou Apartamentos ABC) — o corretor recebe e retorna o contato. O token do SDR
 * nunca é exposto ao client (fica só aqui no server, como no /api/chat).
 *
 * Body: { name (req), phone (req), email?, product?, isAbc?, message? }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const name = String(body?.name || '').trim()
    const phone = String(body?.phone || '').trim()

    if (!name || !phone) {
      return NextResponse.json(
        { error: 'Nome e telefone são obrigatórios' },
        { status: 400 },
      )
    }

    const baseUrl = process.env.SDR_SEARCH_URL
    const apiKey = process.env.SDR_SEARCH_API_KEY
    if (!baseUrl || !apiKey) {
      console.error('[API /contact] SDR_SEARCH_URL/API_KEY ausente')
      return NextResponse.json(
        { error: 'Serviço indisponível no momento. Tente novamente.' },
        { status: 503 },
      )
    }

    const upstream = await fetch(`${baseUrl}/site/lead`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        name,
        phone,
        email: body?.email ? String(body.email).trim() : undefined,
        product: body?.product ? String(body.product).trim() : undefined,
        isAbc: body?.isAbc === true,
        message: body?.message ? String(body.message).trim() : undefined,
      }),
    })

    if (!upstream.ok) {
      console.error('[API /contact] SDR respondeu', upstream.status)
      return NextResponse.json(
        { error: 'Não foi possível enviar agora. Tente novamente.' },
        { status: 502 },
      )
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('[API /contact] Error:', error)
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}
