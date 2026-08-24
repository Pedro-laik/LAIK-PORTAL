import { getTenantConfig } from '@/infra/config/tenant'
import { makeLeadsGateway } from '@/main/factories/infra/gateways'
import { NextRequest, NextResponse } from 'next/server'

/**
 * POST /api/leads
 *
 * Recebe um lead do frontend e envia para o CRM Kenlo via API ingaia.
 * O token da API nunca é exposto ao frontend — passa por aqui.
 *
 * Body esperado:
 * {
 *   name: string (required)
 *   email: string (required)
 *   phone?: string
 *   propertyCode?: string  — código do imóvel (reference)
 *   purpose?: 'sale' | 'rent'
 *   message?: string
 *   source?: string — origem do lead (default: 'portal-kenlo')
 * }
 *
 * Responde com:
 * - 200: { success: true }
 * - 400: { error: string, details?: ... }
 * - 401: { error: string } — se token Kenlo inválido
 * - 500: { error: string }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Validação dos campos obrigatórios
    const errors: string[] = []
    if (!body.name?.trim()) errors.push('Nome é obrigatório')
    if (!body.email?.trim()) errors.push('Email é obrigatório')

    if (errors.length > 0) {
      return NextResponse.json(
        { error: 'Campos obrigatórios ausentes', details: errors },
        { status: 400 },
      )
    }

    // Validação básica de email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(body.email.trim())) {
      return NextResponse.json({ error: 'Email inválido' }, { status: 400 })
    }

    // Mensagem do lead + jornada (empreendimentos de interesse) + campanha (GTM).
    const autoMessage = buildLeadMessage(body)

    const gateway = makeLeadsGateway()

    const result = await gateway.submitLead({
      name: body.name.trim(),
      email: body.email.trim(),
      phone: body.phone || undefined,
      reference: body.propertyCode || undefined,
      purpose: body.purpose || undefined,
      message: autoMessage,
      registerDate: new Date().toISOString(),
    })

    if (result.success) {
      // Log de sucesso (em produção, enviar para analytics/monitoring)
      console.log('[API /leads] Lead enviado:', {
        name: body.name,
        propertyCode: body.propertyCode,
        source: body.source || getTenantConfig().leadSource,
        timestamp: new Date().toISOString(),
      })

      return NextResponse.json({ success: true })
    }

    // Mapear erros da API Kenlo para respostas do portal
    if (result.statusCode === 401) {
      console.error('[API /leads] Token Kenlo inválido!')
      return NextResponse.json(
        {
          error: 'Erro de configuração do sistema. Tente novamente mais tarde.',
        },
        { status: 500 },
      )
    }

    return NextResponse.json(
      {
        error: 'Erro ao enviar seus dados. Tente novamente.',
        details: result.error?.errors?.map((e) => e.message),
      },
      { status: result.statusCode || 500 },
    )
  } catch (error) {
    console.error('[API /leads] Error:', error)
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 },
    )
  }
}

/**
 * Monta a mensagem/descrição do lead: interesse + JORNADA (empreendimentos que o
 * cliente viu no site) + CAMPANHA ("site abyara {nome}" via Google Tag Manager).
 * Tudo vai no campo `message` do CRM (Kenlo/ingaia → Sigavi lê na descrição).
 */
function buildLeadMessage(body: {
  propertyCode?: string
  message?: string
  campaign?: string
  journey?: unknown
}): string {
  const parts: string[] = []

  // 1) mensagem do cliente (ou automática)
  if (body.message?.trim()) {
    parts.push(body.message.trim())
  } else if (body.propertyCode) {
    parts.push(`Olá, tenho interesse no imóvel ${body.propertyCode}.`)
  } else {
    parts.push(
      'Olá, tenho interesse em saber mais sobre os imóveis disponíveis.',
    )
  }

  // 2) jornada no site — produtos de interesse
  const journey = Array.isArray(body.journey)
    ? (body.journey.filter((x) => typeof x === 'string') as string[])
    : []
  if (journey.length > 0) {
    parts.push(
      `Empreendimentos de interesse (jornada no site): ${journey.slice(0, 10).join(', ')}.`,
    )
  }

  // 3) origem/campanha (via GTM quando houver UTM). A origem sai do
  // `leadSource` do tenant — estava escrita "site abyara" fixo, então o lead de
  // qualquer tenant chegava no CRM marcado como da Abyara.
  const origem = getTenantConfig().leadSource
  const campanha = body.campaign?.trim()
    ? `${origem} ${body.campaign.trim()}`
    : origem
  const via = body.campaign?.trim() ? ' — via Google Tag Manager' : ''
  parts.push(`[Origem: ${campanha}${via}]`)

  return parts.join(' ')
}
