import { kenloConfig } from '@/infra/config/kenlo'

/**
 * Gateway real para a API de Leads Kenlo (ingaia).
 *
 * POST http://leads.ingaia.com.br/leads/integration
 * Auth: Authorization: Basic {token}
 *
 * Campos:
 * - reference (string, optional) — código do imóvel
 * - registerDate (string, optional) — ISO date com timezone
 * - name (string, required) — nome do cliente
 * - email (string, required) — email do cliente
 * - phone (string, optional) — formato (00) 0000-00000
 * - purpose (string, optional) — "sale" ou "rent"
 * - message (string, optional) — mensagem do cliente
 */

export interface KenloLeadPayload {
  reference?: string
  registerDate?: string
  name: string
  email: string
  phone?: string
  purpose?: 'sale' | 'rent'
  message?: string
}

export interface KenloLeadErrorResponse {
  message: string | null
  code?: string
  errors?: { message: string; code: string }[]
}

export interface KenloLeadResult {
  success: boolean
  statusCode: number
  error?: KenloLeadErrorResponse
}

export class KenloLeadsGateway {
  private readonly baseUrl: string
  private readonly token: string

  constructor(config?: { baseUrl?: string; token?: string }) {
    this.baseUrl = config?.baseUrl || kenloConfig.leads.baseUrl
    this.token = config?.token || kenloConfig.leads.token
  }

  /**
   * Envia um lead para o CRM Kenlo.
   *
   * @example
   * const result = await gateway.submitLead({
   *   name: 'João da Silva',
   *   email: 'joao@silva.com.br',
   *   phone: '(11) 1515-1010',
   *   reference: 'AP0005',
   *   purpose: 'sale',
   *   message: 'Olá, tenho interesse neste imóvel.',
   * })
   */
  async submitLead(payload: KenloLeadPayload): Promise<KenloLeadResult> {
    // Validação local antes de enviar
    if (!payload.name?.trim()) {
      return {
        success: false,
        statusCode: 400,
        error: {
          message: null,
          errors: [{ message: 'Informe o parâmetro name', code: 'nameIsUndefined' }],
        },
      }
    }

    if (!payload.email?.trim()) {
      return {
        success: false,
        statusCode: 400,
        error: {
          message: null,
          errors: [{ message: 'Informe o parâmetro email', code: 'emailIsUndefined' }],
        },
      }
    }

    const body: KenloLeadPayload = {
      name: payload.name.trim(),
      email: payload.email.trim(),
      registerDate: payload.registerDate || new Date().toISOString(),
      ...(payload.reference && { reference: payload.reference }),
      ...(payload.phone && { phone: this.formatPhone(payload.phone) }),
      ...(payload.purpose && { purpose: payload.purpose }),
      ...(payload.message && { message: payload.message.trim() }),
    }

    try {
      const url = `${this.baseUrl}/leads/integration`

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Basic ${this.token}`,
        },
        body: JSON.stringify(body),
      })

      if (response.ok) {
        return { success: true, statusCode: response.status }
      }

      // Tratar erros conhecidos
      const errorBody: KenloLeadErrorResponse = await response.json().catch(() => ({
        message: 'Erro desconhecido',
      }))

      console.error('[KenloLeadsGateway] Error:', response.status, errorBody)

      return {
        success: false,
        statusCode: response.status,
        error: errorBody,
      }
    } catch (error) {
      console.error('[KenloLeadsGateway] Network error:', error)
      return {
        success: false,
        statusCode: 500,
        error: { message: 'Erro de conexão com o servidor de leads' },
      }
    }
  }

  /**
   * Formata o telefone para o padrão esperado pela API: (00) 0000-00000
   */
  private formatPhone(phone: string): string {
    // Remove tudo que não é número
    const digits = phone.replace(/\D/g, '')

    if (digits.length === 11) {
      return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`
    }
    if (digits.length === 10) {
      return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`
    }

    // Se não encaixar no padrão, retorna como veio
    return phone
  }
}
