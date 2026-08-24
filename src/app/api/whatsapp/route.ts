import { NextRequest, NextResponse } from 'next/server'
import { makeLeadsGateway } from '@/main/factories/infra/gateways'

/**
 * POST /api/whatsapp
 *
 * Registra o lead no CRM E retorna o link de WhatsApp do corretor.
 * Dupla ação: salva no CRM + redireciona para WhatsApp.
 *
 * Body:
 * {
 *   name: string (required)
 *   email: string (required)
 *   phone?: string
 *   propertyCode?: string
 *   brokerPhone: string (required) — número do corretor
 *   purpose?: 'sale' | 'rent'
 * }
 *
 * Responde com:
 * {
 *   success: boolean
 *   whatsappUrl: string — link wa.me pronto para abrir
 *   leadSent: boolean — se o lead foi registrado no CRM
 * }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Validações
    if (!body.name?.trim()) {
      return NextResponse.json({ error: 'Nome é obrigatório' }, { status: 400 })
    }

    if (!body.brokerPhone?.trim()) {
      return NextResponse.json({ error: 'Número do corretor é obrigatório' }, { status: 400 })
    }

    // Montar mensagem para WhatsApp
    const whatsappMessage = buildWhatsAppMessage(body)
    const brokerDigits = body.brokerPhone.replace(/\D/g, '')
    // Adicionar código do Brasil se não tiver
    const fullNumber = brokerDigits.startsWith('55') ? brokerDigits : `55${brokerDigits}`
    const whatsappUrl = `https://wa.me/${fullNumber}?text=${encodeURIComponent(whatsappMessage)}`

    // Tentar registrar lead no CRM (não bloqueia o WhatsApp se falhar)
    let leadSent = false
    if (body.email?.trim()) {
      try {
        const gateway = makeLeadsGateway()
        const result = await gateway.submitLead({
          name: body.name.trim(),
          email: body.email.trim(),
          phone: body.phone || undefined,
          reference: body.propertyCode || undefined,
          purpose: body.purpose || undefined,
          message: `${whatsappMessage} [Via WhatsApp]`,
          registerDate: new Date().toISOString(),
        })
        leadSent = result.success
      } catch (error) {
        console.warn('[API /whatsapp] Erro ao registrar lead no CRM:', error)
      }
    }

    return NextResponse.json({
      success: true,
      whatsappUrl,
      leadSent,
    })
  } catch (error) {
    console.error('[API /whatsapp] Error:', error)
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}

function buildWhatsAppMessage(body: {
  name?: string
  propertyCode?: string
  purpose?: string
}): string {
  const parts: string[] = [`Olá! Meu nome é ${body.name}.`]

  if (body.propertyCode) {
    parts.push(`Tenho interesse no imóvel ${body.propertyCode}.`)
  } else {
    parts.push('Gostaria de mais informações sobre imóveis disponíveis.')
  }

  parts.push('Aguardo retorno. Obrigado!')

  return parts.join(' ')
}
