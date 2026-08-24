import type { ILyaChatRequest, ILyaChatResponse } from '@/domain/models/chat'
import { getTenantConfig } from '@/infra/config/tenant'
import {
  assistantIdentity,
  defaultAssistant,
  isAssistantKey,
} from '@/presentation/config/assistant'
import { type NextRequest, NextResponse } from 'next/server'

/**
 * BFF do chat. Recebe a mensagem do client e repassa pro SDR `/site/chat` com a
 * apikey SECRETA (server-side — nunca vai pro browser). O SDR roda a pipeline
 * real em modo `web` (sem Sigavi/descarte/handoff).
 *
 * O nome do assistente NÃO vai pro upstream: o SDR é escolhido pela URL. Ou
 * seja, a identidade (Laik/Gaby/May) é só nossa, de exibição.
 */
export async function POST(request: NextRequest) {
  let body: ILyaChatRequest
  try {
    body = (await request.json()) as ILyaChatRequest
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 })
  }

  const message = body?.message?.trim()
  if (!message) {
    return NextResponse.json({ error: 'message obrigatória' }, { status: 400 })
  }

  // sessionId estável por conversa — o hook reenvia o que devolvemos aqui.
  const sessionId = body.sessionId || `web-${crypto.randomUUID()}`

  // Qual SDR atende: 'may' (imóveis PRONTOS → sdr-prontos) vs. o resto
  // ('laik' no portal Laik, 'gaby' no Abyara → sdr-laik, a busca de lançamentos).
  // A aba Prontos do site manda assistant:'may'.
  const isMay = body.assistant === 'may'
  const assistantName = assistantIdentity(
    isAssistantKey(body.assistant) ? body.assistant : defaultAssistant(),
  ).name
  const baseUrl = isMay
    ? process.env.SDR_PRONTOS_URL
    : process.env.SDR_SEARCH_URL
  const apiKey = isMay
    ? process.env.SDR_PRONTOS_API_KEY
    : process.env.SDR_SEARCH_API_KEY
  if (!baseUrl || !apiKey) {
    const res: ILyaChatResponse = {
      message: `O chat da ${assistantName} ainda não está configurado neste ambiente.`,
      sessionId,
    }
    return NextResponse.json(res)
  }

  try {
    // Repassa o histórico da conversa junto com a mensagem: o SDR estava
    // re-saudando a cada turno (não mantinha estado só pelo sessionId), então
    // enviamos o contexto completo pra ele não "esquecer" a conversa.
    const history = Array.isArray(body.history) ? body.history : []

    // Contato + flag de autenticado: depois que o usuário loga no site (limite de
    // 5 msgs), mandamos o telefone/nome reais e `authenticated:true` — é o que o
    // SDR usa pra liberar o handoff pro Sigavi (marcado origem site). Enquanto não
    // logado, vai sem isso e o SDR só conversa (sem handoff).
    //
    // Tenant de demonstração (`crmHandoff: false`, ver tenant.ts): o chat conversa
    // igual, mas NADA de contato sobe. Sem `authenticated` o SDR não abre handoff,
    // então uma conversa de demo não vira lead no CRM de um cliente real. A trava
    // é aqui, no servidor, porque o client manda o que quiser.
    const { crmHandoff } = getTenantConfig()
    const upstream = await fetch(`${baseUrl}/site/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        message,
        sessionId,
        history,
        authenticated: crmHandoff && body.authenticated === true,
        name: crmHandoff ? body.name || undefined : undefined,
        phone: crmHandoff ? body.phone || undefined : undefined,
      }),
    })

    if (!upstream.ok) {
      const res: ILyaChatResponse = {
        message:
          'Ops, tive um problema pra responder agora. Pode tentar de novo?',
        sessionId,
      }
      return NextResponse.json(res)
    }

    const data = (await upstream.json()) as {
      reply?: string
      needsLogin?: boolean
    }
    const res: ILyaChatResponse = {
      message: data.reply || 'Desculpa, não consegui responder agora.',
      sessionId,
      // O SDR quis transferir pro corretor mas falta telefone verificado — o
      // painel do chat abre o login AGORA (momento da conversão).
      //
      // Sem handoff (demo), o pedido de login é ENGOLIDO: logar não destravaria
      // nada (o contato nunca sobe), e o painel ficaria pedindo login em loop.
      needsLogin: crmHandoff && data.needsLogin === true,
    }
    return NextResponse.json(res)
  } catch {
    const res: ILyaChatResponse = {
      message:
        'Ops, tive um problema pra responder agora. Pode tentar de novo?',
      sessionId,
    }
    return NextResponse.json(res)
  }
}
