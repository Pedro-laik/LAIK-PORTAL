/**
 * Envia o código OTP pelo WhatsApp via 360dialog — a MESMA infra que a Gaby usa
 * (endpoint waba-v2.360dialog.io/messages, header D360-API-KEY). Espelha o
 * sender do SDR_LAIK.
 *
 * ⚠️ Login OTP é SEMPRE fora da janela de 24h (o usuário não mandou mensagem
 * antes), então o Meta exige um **template HSM aprovado** (categoria
 * authentication). Por isso enviamos via template, não texto livre.
 *
 * Env:
 *  - WHATSAPP_360DIALOG_TOKEN: token 360dialog (reusar o do sdr-laik).
 *  - WHATSAPP_OTP_TEMPLATE: nome do template de OTP aprovado (ex.: 'abyara_otp'),
 *    com o código no parâmetro {{1}} do corpo.
 *  - WHATSAPP_OTP_LANG: idioma do template (default pt_BR).
 *
 * Sem token/template:
 *  - dev: NÃO envia — o código volta no /api/auth/send-otp (devCode) p/ teste.
 *  - produção: lança erro (não deixa "logar" sem enviar de verdade).
 */
const DIALOG_URL =
  process.env.WHATSAPP_360DIALOG_URL || 'https://waba-v2.360dialog.io/messages'

export function otpDeliveryConfigured(): boolean {
  return !!(
    process.env.WHATSAPP_360DIALOG_TOKEN && process.env.WHATSAPP_OTP_TEMPLATE
  )
}

export async function sendOtpWhatsapp(
  phone: string,
  code: string,
): Promise<void> {
  const apiKey = process.env.WHATSAPP_360DIALOG_TOKEN
  const template = process.env.WHATSAPP_OTP_TEMPLATE
  const lang = process.env.WHATSAPP_OTP_LANG || 'pt_BR'

  if (!apiKey || !template) {
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[OTP][dev] código para ${maskPhone(phone)}: ${code}`)
      return
    }
    throw new Error(
      'OTP WhatsApp não configurado (WHATSAPP_360DIALOG_TOKEN / WHATSAPP_OTP_TEMPLATE)',
    )
  }

  // Template de AUTENTICAÇÃO (exigido pelo Meta p/ código de acesso) tem um
  // botão "Copiar código" — o código vai no corpo {{1}} E no botão (sub_type url,
  // index 0), conforme a API do WhatsApp. Se um dia usar template sem botão,
  // setar WHATSAPP_OTP_BUTTON=false.
  const components: Record<string, unknown>[] = [
    { type: 'body', parameters: [{ type: 'text', text: code }] },
  ]
  if (process.env.WHATSAPP_OTP_BUTTON !== 'false') {
    components.push({
      type: 'button',
      sub_type: 'url',
      index: '0',
      parameters: [{ type: 'text', text: code }],
    })
  }

  const payload = {
    messaging_product: 'whatsapp',
    to: normalizePhone(phone),
    type: 'template',
    template: {
      name: template,
      language: { code: lang },
      components,
    },
  }

  const res = await fetch(DIALOG_URL, {
    method: 'POST',
    headers: { 'D360-API-KEY': apiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })

  if (!res.ok) {
    const detail = await res.text().catch(() => '')
    throw new Error(`360dialog respondeu ${res.status}: ${detail.slice(0, 200)}`)
  }
}

/** Garante DDI 55 e só dígitos (formato que o 360dialog espera). */
function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '')
  return digits.startsWith('55') ? digits : `55${digits}`
}

/** Mascara p/ log (LGPD): não vaza o telefone cru. */
function maskPhone(raw: string): string {
  const d = raw.replace(/\D/g, '')
  return d.length >= 4 ? `***${d.slice(-4)}` : '***'
}
