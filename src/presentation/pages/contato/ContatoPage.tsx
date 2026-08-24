'use client'

import { getTenantConfig } from '@/infra/config/tenant'
import { submitLead } from '@/infra/services/api'
import { MainLayout } from '@/presentation/layouts/MainLayout'
import { useState } from 'react'
import { toast } from 'react-toastify'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * Assuntos do "Fale conosco" (pedido da reunião de 05/08/2026: separar o contato
 * por canal responsável).
 *
 * ⚠️ POR QUE O ASSUNTO VAI NA MENSAGEM, E NÃO PRA UM E-MAIL POR SETOR: este
 * formulário não envia e-mail — nunca enviou. Ele cria uma ficha no Sigavi via
 * SDR (`/site/lead`), que cai na roleta de corretores. Rotear por e-mail exigiria
 * configurar serviço de envio (Resend/SMTP), que o projeto não tem, mais a lista
 * de e-mails por setor, que a Abyara ainda não mandou. Enquanto isso, o assunto
 * viaja no corpo do lead: quem tria no Sigavi lê "Imprensa / parcerias" e
 * encaminha, em vez de tratar um jornalista como comprador.
 * Decisão do Erick em 06/08 (opção B de três).
 */
const ASSUNTOS = [
  'Quero comprar um imóvel',
  'Já sou cliente / pós-venda',
  'Quero anunciar meu imóvel',
  'Trabalhe conosco',
  'Imprensa / parcerias',
  'Outros assuntos',
] as const

interface ContatoForm {
  name: string
  email: string
  phone: string
  subject: string
  message: string
}

type ContatoErrors = Partial<Record<keyof ContatoForm, string>>

const EMPTY_FORM: ContatoForm = {
  name: '',
  email: '',
  phone: '',
  subject: ASSUNTOS[0],
  message: '',
}

function getInstagramHandle(url: string): string {
  const handle = url.replace(/\/$/, '').split('/').filter(Boolean).pop()

  return handle ? `@${handle}` : 'Instagram'
}

function validateContato(form: ContatoForm): ContatoErrors {
  const errors: ContatoErrors = {}
  if (!form.name.trim()) errors.name = 'Informe seu nome.'
  if (!form.email.trim()) errors.email = 'Informe seu e-mail.'
  else if (!EMAIL_REGEX.test(form.email.trim()))
    errors.email = 'E-mail inválido.'
  if (!form.phone.trim()) errors.phone = 'Informe seu telefone.'
  if (!form.message.trim()) errors.message = 'Escreva uma mensagem.'
  return errors
}

export function ContatoPage() {
  const { branding, leadSource } = getTenantConfig()
  const instagramHandle = branding.social.instagram
    ? getInstagramHandle(branding.social.instagram)
    : ''

  const [form, setForm] = useState<ContatoForm>(EMPTY_FORM)
  const [errors, setErrors] = useState<ContatoErrors>({})
  const [submitting, setSubmitting] = useState(false)

  const setField =
    (field: keyof ContatoForm) =>
    (
      e: React.ChangeEvent<
        HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
      >,
    ) => {
      setForm((prev) => ({ ...prev, [field]: e.target.value }))
      setErrors((prev) =>
        prev[field] ? { ...prev, [field]: undefined } : prev,
      )
    }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submitting) return

    const nextErrors = validateContato(form)
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      toast.error('Verifique os campos destacados.')
      return
    }

    setSubmitting(true)
    try {
      const result = await submitLead({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        // O assunto abre a mensagem pra quem tria o lead no Sigavi ver de cara
        // do que se trata (ver a nota em ASSUNTOS).
        message: `[${form.subject}] ${form.message.trim()}`,
        source: `${leadSource}-contato`,
      })

      if (result.success) {
        toast.success('Mensagem enviada! Em breve entraremos em contato.')
        setForm(EMPTY_FORM)
        setErrors({})
      } else {
        toast.error(result.error || 'Não foi possível enviar. Tente novamente.')
      }
    } catch {
      toast.error('Não foi possível enviar. Tente novamente.')
    } finally {
      setSubmitting(false)
    }
  }

  const inputBase =
    'border rounded-xl px-4 py-3 font-manrope text-sm text-[#1a1a1a] outline-none transition-colors'

  return (
    <MainLayout>
      <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-16">
        {/* Header */}
        <div className="max-w-2xl mb-12">
          <p className="font-manrope text-sm font-semibold uppercase tracking-widest text-[#808080] mb-4">
            Fale conosco
          </p>
          <h1 className="font-manrope text-4xl font-bold text-[#1a1a1a] mb-4">
            Entre em contato
          </h1>
          <p className="font-manrope text-base text-[#595959] leading-relaxed">
            Nossa equipe está disponível para tirar dúvidas e ajudar você a
            encontrar o imóvel ideal. Escolha o canal de sua preferência.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Canais de contato */}
          <div className="flex flex-col gap-6">
            {/* Telefone */}
            {branding.phone && (
              <div className="flex items-start gap-4 p-6 rounded-2xl border border-[#f2f2f2] bg-[#fafafa]">
                <div className="w-12 h-12 rounded-xl bg-[var(--marca-10)] flex items-center justify-center flex-shrink-0">
                  <svg
                    className="text-[var(--marca)]"
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden
                  >
                    <path
                      d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.6 21 3 13.4 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1L6.6 10.8z"
                      fill="currentColor"
                    />
                  </svg>
                </div>
                <div>
                  <p className="font-manrope text-sm font-semibold text-[#1a1a1a] mb-1">
                    Telefone
                  </p>
                  <p className="font-manrope text-base text-[#595959]">
                    {branding.phone}
                  </p>
                  <p className="font-manrope text-xs text-[#808080] mt-1">
                    Seg–Sex: 9h–18h | Sáb: 9h–13h
                  </p>
                </div>
              </div>
            )}

            {/* WhatsApp */}
            {branding.whatsapp && (
              <a
                href={`https://wa.me/${branding.whatsapp}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-4 p-6 rounded-2xl border border-[#f2f2f2] bg-[#fafafa] hover:border-[var(--marca)] hover:shadow-md transition-all"
              >
                <div className="w-12 h-12 rounded-xl bg-[#25D366]/10 flex items-center justify-center flex-shrink-0">
                  <svg
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden
                  >
                    <path
                      d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"
                      fill="#25D366"
                    />
                    <path
                      d="M12 2C6.477 2 2 6.477 2 12c0 1.89.525 3.66 1.438 5.168L2 22l4.978-1.304A9.956 9.956 0 0 0 12 22c5.523 0 10-4.477 10-10S17.523 2 12 2zm0 18a7.952 7.952 0 0 1-4.073-1.117l-.292-.173-3.027.793.807-2.952-.19-.303A7.96 7.96 0 0 1 4 12c0-4.411 3.589-8 8-8s8 3.589 8 8-3.589 8-8 8z"
                      fill="#25D366"
                    />
                  </svg>
                </div>
                <div>
                  <p className="font-manrope text-sm font-semibold text-[#1a1a1a] mb-1">
                    WhatsApp
                  </p>
                  <p className="font-manrope text-base text-[#595959]">
                    Atendimento rápido pelo chat
                  </p>
                  <p className="font-manrope text-xs text-[var(--marca)] mt-1 font-semibold">
                    Clique para conversar →
                  </p>
                </div>
              </a>
            )}

            {/* E-mail */}
            {branding.email && (
              <a
                href={`mailto:${branding.email}`}
                className="flex items-start gap-4 p-6 rounded-2xl border border-[#f2f2f2] bg-[#fafafa] hover:border-[var(--marca)] hover:shadow-md transition-all"
              >
                <div className="w-12 h-12 rounded-xl bg-[var(--marca-10)] flex items-center justify-center flex-shrink-0">
                  <svg
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden
                  >
                    <path
                      d="M4 7.00005L10.2 11.65C11.2667 12.45 12.7333 12.45 13.8 11.65L20 7"
                      stroke="var(--marca)"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <rect
                      x="3"
                      y="5"
                      width="18"
                      height="14"
                      rx="2"
                      stroke="var(--marca)"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
                <div>
                  <p className="font-manrope text-sm font-semibold text-[#1a1a1a] mb-1">
                    E-mail
                  </p>
                  <p className="font-manrope text-base text-[#595959]">
                    {branding.email}
                  </p>
                  <p className="font-manrope text-xs text-[var(--marca)] mt-1 font-semibold">
                    Envie um e-mail →
                  </p>
                </div>
              </a>
            )}

            {/* Instagram */}
            {branding.social.instagram && (
              <a
                href={branding.social.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-4 p-6 rounded-2xl border border-[#f2f2f2] bg-[#fafafa] hover:border-[var(--marca)] hover:shadow-md transition-all"
              >
                <div className="w-12 h-12 rounded-xl bg-[#E1306C]/10 flex items-center justify-center flex-shrink-0">
                  <svg
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden
                  >
                    <path
                      d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z"
                      fill="#E1306C"
                    />
                  </svg>
                </div>
                <div>
                  <p className="font-manrope text-sm font-semibold text-[#1a1a1a] mb-1">
                    Instagram
                  </p>
                  <p className="font-manrope text-base text-[#595959]">
                    {instagramHandle}
                  </p>
                  <p className="font-manrope text-xs text-[var(--marca)] mt-1 font-semibold">
                    Ver perfil →
                  </p>
                </div>
              </a>
            )}
          </div>

          {/* Formulário */}
          <div className="rounded-2xl border border-[#f2f2f2] bg-white p-8">
            <h2 className="font-manrope text-xl font-bold text-[#1a1a1a] mb-6">
              Envie uma mensagem
            </h2>
            <form
              className="flex flex-col gap-4"
              onSubmit={handleSubmit}
              noValidate
            >
              <div className="flex flex-col gap-1">
                <label className="font-manrope text-sm font-semibold text-[#1a1a1a]">
                  Nome
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={setField('name')}
                  placeholder="Seu nome completo"
                  aria-invalid={!!errors.name}
                  className={`${inputBase} ${errors.name ? 'border-red-500 focus:border-red-500' : 'border-[#d8d8d8] focus:border-[var(--marca)]'}`}
                />
                {errors.name && (
                  <span className="font-manrope text-xs text-red-500">
                    {errors.name}
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-manrope text-sm font-semibold text-[#1a1a1a]">
                  E-mail
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={setField('email')}
                  placeholder="seu@email.com"
                  aria-invalid={!!errors.email}
                  className={`${inputBase} ${errors.email ? 'border-red-500 focus:border-red-500' : 'border-[#d8d8d8] focus:border-[var(--marca)]'}`}
                />
                {errors.email && (
                  <span className="font-manrope text-xs text-red-500">
                    {errors.email}
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-manrope text-sm font-semibold text-[#1a1a1a]">
                  Telefone
                </label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={setField('phone')}
                  placeholder="(11) 00000-0000"
                  aria-invalid={!!errors.phone}
                  className={`${inputBase} ${errors.phone ? 'border-red-500 focus:border-red-500' : 'border-[#d8d8d8] focus:border-[var(--marca)]'}`}
                />
                {errors.phone && (
                  <span className="font-manrope text-xs text-red-500">
                    {errors.phone}
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-manrope text-sm font-semibold text-[#1a1a1a]">
                  Assunto
                </label>
                <select
                  value={form.subject}
                  onChange={setField('subject')}
                  className={`${inputBase} border-[#d8d8d8] focus:border-[var(--marca)] bg-white`}
                >
                  {ASSUNTOS.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-manrope text-sm font-semibold text-[#1a1a1a]">
                  Mensagem
                </label>
                <textarea
                  rows={4}
                  value={form.message}
                  onChange={setField('message')}
                  placeholder="Como podemos ajudar você?"
                  aria-invalid={!!errors.message}
                  className={`${inputBase} resize-none ${errors.message ? 'border-red-500 focus:border-red-500' : 'border-[#d8d8d8] focus:border-[var(--marca)]'}`}
                />
                {errors.message && (
                  <span className="font-manrope text-xs text-red-500">
                    {errors.message}
                  </span>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-14 bg-[var(--marca)] hover:bg-[var(--marca-escura)] disabled:opacity-50 disabled:cursor-not-allowed text-white font-manrope font-bold text-base rounded-2xl transition-colors"
              >
                {submitting ? 'Enviando…' : 'Enviar mensagem'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </MainLayout>
  )
}
