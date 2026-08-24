'use client'

import { Dismiss20Regular } from '@fluentui/react-icons'
import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Portão de captura antes do booking (pedido Abyara 05/08/2026).
 *
 * O Eric perguntou ao Ygor se acessar a apresentação do empreendimento deveria
 * exigir contato; o Ygor respondeu "sim, número de WhatsApp ou e-mail — se for
 * mais prático, pode forçar o login ao clicar".
 *
 * POR QUE PEDE NOME E WHATSAPP, e não "e-mail OU WhatsApp":
 * o lead precisa chegar no Sigavi como handoff normal (decisão do Eric), e o
 * caminho que faz isso é o /api/contact → SDR_LAIK /site/lead, que EXIGE nome e
 * telefone. E-mail sozinho não cria ficha — o contato viraria um lead perdido.
 * Por isso o e-mail fica opcional e o WhatsApp obrigatório: é o que o sistema de
 * destino aceita, não preferência de tela.
 *
 * Só pede UMA VEZ por navegador: quem já deixou o contato abre os próximos
 * bookings direto. Pedir de novo a cada clique afastaria quem já se identificou.
 */
const JA_IDENTIFICADO = 'abyara-booking-contato'

interface Contato {
  nome: string
  telefone: string
  email?: string
}

function contatoSalvo(): Contato | null {
  if (typeof window === 'undefined') return null
  try {
    const cru = window.localStorage.getItem(JA_IDENTIFICADO)
    if (!cru) return null
    const c = JSON.parse(cru) as Contato
    return c?.nome && c?.telefone ? c : null
  } catch {
    return null
  }
}

/** Só dígitos, para o Sigavi receber o telefone limpo. */
const soDigitos = (v: string) => v.replace(/\D/g, '')

/** (11) 98765-4321 enquanto digita — ajuda a pessoa a ver que faltou dígito. */
function mascara(v: string): string {
  const d = soDigitos(v).slice(0, 11)
  if (d.length <= 2) return d
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  if (d.length <= 10)
    return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
}

interface BookingGateProps {
  /** URL do booking/apresentação. */
  url: string
  /** Nome do empreendimento — vai no lead pro Sigavi. */
  empreendimento: string
  /** Como o gatilho aparece na tela. */
  children: React.ReactNode
  className?: string
}

export const BookingGate = ({
  url,
  empreendimento,
  children,
  className = '',
}: BookingGateProps) => {
  const [aberto, setAberto] = useState(false)
  const [nome, setNome] = useState('')
  const [telefone, setTelefone] = useState('')
  const [email, setEmail] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    if (aberto) dialogRef.current?.showModal()
  }, [aberto])

  const abrirBooking = useCallback(() => {
    window.open(url, '_blank', 'noopener,noreferrer')
  }, [url])

  const aoClicar = (e: React.MouseEvent) => {
    e.preventDefault()
    // Já se identificou antes? Vai direto.
    if (contatoSalvo()) {
      abrirBooking()
      return
    }
    setAberto(true)
  }

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault()
    setErro('')

    const tel = soDigitos(telefone)
    if (nome.trim().length < 2) {
      setErro('Escreva seu nome.')
      return
    }
    // 10 = fixo com DDD, 11 = celular com DDD.
    if (tel.length < 10) {
      setErro('WhatsApp incompleto — inclua o DDD.')
      return
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErro('E-mail inválido.')
      return
    }

    setEnviando(true)
    try {
      const resp = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: nome.trim(),
          phone: tel,
          email: email.trim() || undefined,
          // `product` é o que faz a ficha chegar no Sigavi com o empreendimento
          // certo — é o ponto do pedido do Eric.
          product: empreendimento,
          message: `Solicitou acesso à apresentação completa de ${empreendimento} pelo site.`,
        }),
      })
      if (!resp.ok) throw new Error()

      window.localStorage.setItem(
        JA_IDENTIFICADO,
        JSON.stringify({ nome: nome.trim(), telefone: tel, email: email.trim() }),
      )
      setAberto(false)
      abrirBooking()
    } catch {
      // Não segura a apresentação por falha nossa: registra o problema e libera.
      // Perder o lead é ruim; travar quem quer ver o material é pior.
      console.error('[BookingGate] falha ao registrar o contato')
      setAberto(false)
      abrirBooking()
    } finally {
      setEnviando(false)
    }
  }

  return (
    <>
      <button type="button" onClick={aoClicar} className={className}>
        {children}
      </button>

      {aberto && (
        <dialog
          ref={dialogRef}
          onClose={() => setAberto(false)}
          onClick={(e) => {
            if (e.target === dialogRef.current) setAberto(false)
          }}
          className="fixed inset-0 z-[100] m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-0 backdrop:bg-black/60"
        >
          <form onSubmit={enviar} className="flex flex-col gap-4 p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-manrope text-lg font-bold text-[#1a1a1a]">
                  Ver apresentação completa
                </h2>
                <p className="mt-1 font-manrope text-sm text-[#595959]">
                  Deixe seu contato e um corretor da Abyara acompanha seu
                  interesse em {empreendimento}.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAberto(false)}
                aria-label="Fechar"
                className="flex size-9 flex-shrink-0 items-center justify-center rounded-full text-[#595959] transition-colors hover:bg-[#f2f2f2]"
              >
                <Dismiss20Regular className="size-5" />
              </button>
            </div>

            <input
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Seu nome"
              autoComplete="name"
              className="w-full rounded-xl border border-[#d8d8d8] px-4 py-3 font-manrope text-sm text-[#1a1a1a] outline-none transition-colors focus:border-[#298ee6]"
            />
            <input
              value={telefone}
              onChange={(e) => setTelefone(mascara(e.target.value))}
              placeholder="WhatsApp com DDD"
              inputMode="tel"
              autoComplete="tel"
              className="w-full rounded-xl border border-[#d8d8d8] px-4 py-3 font-manrope text-sm text-[#1a1a1a] outline-none transition-colors focus:border-[#298ee6]"
            />
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="E-mail (opcional)"
              inputMode="email"
              autoComplete="email"
              className="w-full rounded-xl border border-[#d8d8d8] px-4 py-3 font-manrope text-sm text-[#1a1a1a] outline-none transition-colors focus:border-[#298ee6]"
            />

            {erro && (
              <p className="font-manrope text-sm text-[#c0392b]">{erro}</p>
            )}

            <button
              type="submit"
              disabled={enviando}
              className="w-full rounded-xl bg-[#298ee6] py-3 font-manrope text-sm font-bold text-white transition-colors hover:bg-[#1f7ad4] disabled:opacity-60"
            >
              {enviando ? 'Abrindo…' : 'Acessar apresentação'}
            </button>

            <p className="font-manrope text-[11px] leading-4 text-[#808080]">
              Ao continuar, você concorda em ser contatado pela Abyara sobre este
              empreendimento.
            </p>
          </form>
        </dialog>
      )}
    </>
  )
}
