import type { KenloLeadPayload, KenloLeadResult } from '@/infra/gateways/KenloLeadsGateway'

/**
 * Gateway de leads temporário (stub).
 *
 * Apenas registra o lead recebido — NÃO envia para nenhum CRM externo.
 * Substitui a integração Kenlo (legado) até o fluxo de leads Laik (P4, do Pedro)
 * ficar pronto. Reaproveita os tipos de contrato existentes só para tipagem.
 */
export class StubLeadsGateway {
  async submitLead(payload: KenloLeadPayload): Promise<KenloLeadResult> {
    // Não logar PII crua (LGPD): telefone mascarado, nome/email só como presença.
    console.log('[StubLeadsGateway] Lead recebido (não enviado a nenhum CRM):', {
      reference: payload.reference,
      purpose: payload.purpose,
      hasName: !!payload.name,
      hasEmail: !!payload.email,
      phone: payload.phone ? `***${String(payload.phone).slice(-4)}` : undefined,
    })

    return { success: true, statusCode: 200 }
  }
}
