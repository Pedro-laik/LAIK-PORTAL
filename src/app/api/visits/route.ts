import { getTenantConfig } from '@/infra/config/tenant'
import { makeLeadsGateway } from '@/main/factories/infra/gateways'
import { NextRequest, NextResponse } from 'next/server'

/**
 * POST /api/visits
 *
 * Agenda uma visita. Registra o lead no CRM Kenlo com a mensagem
 * contendo data e horário desejados.
 *
 * Body:
 * {
 *   name: string (required)
 *   email: string (required)
 *   phone: string (required)
 *   propertyCode: string (required)
 *   date: string (required) — formato YYYY-MM-DD
 *   time: string (required) — formato HH:MM
 *   purpose?: 'sale' | 'rent'
 *   message?: string
 * }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Validações
    const errors: string[] = []
    if (!body.name?.trim()) errors.push('Nome é obrigatório')
    if (!body.email?.trim()) errors.push('Email é obrigatório')
    if (!body.phone?.trim()) errors.push('Telefone é obrigatório')
    if (!body.propertyCode?.trim())
      errors.push('Código do imóvel é obrigatório')
    if (!body.date) errors.push('Data é obrigatória')
    if (!body.time) errors.push('Horário é obrigatório')

    if (errors.length > 0) {
      return NextResponse.json(
        { error: 'Campos obrigatórios ausentes', details: errors },
        { status: 400 },
      )
    }

    // Formatar a data para exibição (time é período em texto, não HH:MM)
    const dateObj = new Date(`${body.date}T12:00:00`)
    const formattedDate = dateObj.toLocaleDateString('pt-BR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })

    // Construir mensagem de agendamento
    const visitMessage = [
      `Agendamento de visita — Imóvel ${body.propertyCode}`,
      `Data: ${formattedDate} — ${body.time}`,
      `Nome: ${body.name}`,
      `Telefone: ${body.phone}`,
      body.message ? `Observação: ${body.message}` : '',
      // Marca do tenant: estava "Portal Abyara" fixo, e a visita agendada em
      // qualquer tenant chegava no CRM como da Abyara.
      `[Origem: Portal ${getTenantConfig().branding.name} - Agendamento de Visita]`,
    ]
      .filter(Boolean)
      .join('\n')

    // Enviar para o gateway de leads (stub até o fluxo Laik / P4)
    const gateway = makeLeadsGateway()
    const result = await gateway.submitLead({
      name: body.name.trim(),
      email: body.email.trim(),
      phone: body.phone,
      reference: body.propertyCode,
      purpose: body.purpose || undefined,
      message: visitMessage,
      registerDate: new Date().toISOString(),
    })

    if (result.success) {
      console.log('[API /visits] Visita agendada:', {
        propertyCode: body.propertyCode,
        date: body.date,
        time: body.time,
        name: body.name,
      })

      return NextResponse.json({
        success: true,
        visit: {
          propertyCode: body.propertyCode,
          date: body.date,
          time: body.time,
          name: body.name,
          status: 'agendada',
        },
      })
    }

    return NextResponse.json(
      { error: 'Erro ao agendar visita. Tente novamente.' },
      { status: result.statusCode || 500 },
    )
  } catch (error) {
    console.error('[API /visits] Error:', error)
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 },
    )
  }
}
