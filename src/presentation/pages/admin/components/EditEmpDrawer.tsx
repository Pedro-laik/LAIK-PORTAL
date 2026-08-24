'use client'

import { useState } from 'react'
import type { PainelEmp } from '../painelApi'

/**
 * Drawer de EDIÇÃO real de um empreendimento (coleção `conteudo`): descrição,
 * características (condomínio + unidade) e o destaque do banner (preço + frase
 * curta com limite de caracteres). Salvar → PUT no BFF → vale no site na hora.
 */

const MAX_DESTAQUE_TEXTO = 80
const MAX_DESTAQUE_PRECO = 40

const inputCls =
  'w-full rounded-xl border border-[#dcdcdc] bg-white px-3.5 py-2.5 text-[14px] text-[#1a1a1a] font-manrope outline-none focus:border-[#298ee6] transition-colors placeholder:text-[#b0b0b0]'

const Field = ({
  label,
  hint,
  children,
}: {
  label: string
  hint?: string
  children: React.ReactNode
}) => (
  <div className="flex flex-col gap-1.5">
    <span className="text-[13px] font-semibold text-[#3a3a3a] font-manrope">
      {label}
      {hint && (
        <span className="ml-2 font-normal text-[#9a9a9a] text-[12px]">
          {hint}
        </span>
      )}
    </span>
    {children}
  </div>
)

const CloseIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <path
      d="M6 6l12 12M18 6L6 18"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
)

const ChipsEditor = ({
  values,
  onChange,
  placeholder,
}: {
  values: string[]
  onChange: (next: string[]) => void
  placeholder: string
}) => {
  const [input, setInput] = useState('')
  const add = () => {
    const v = input.trim()
    if (!v) return
    if (!values.some((x) => x.toLowerCase() === v.toLowerCase()))
      onChange([...values, v])
    setInput('')
  }
  return (
    <div className="flex flex-col gap-1.5">
      <input
        className={inputCls}
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            add()
          }
        }}
        placeholder={placeholder}
      />
      {values.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {values.map((v) => (
            <span
              key={v}
              className="flex items-center gap-1 text-[13px] bg-[#eef4fb] text-[#1f6fc0] rounded-full pl-3 pr-1.5 py-1"
            >
              {v}
              <button
                type="button"
                onClick={() => onChange(values.filter((x) => x !== v))}
                className="hover:bg-[#d9e6f5] rounded-full p-0.5"
                aria-label={`Remover ${v}`}
              >
                <CloseIcon className="w-3.5 h-3.5" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

interface EditEmpDrawerProps {
  emp: PainelEmp
  onClose: () => void
  onSave: (emp: PainelEmp) => Promise<void>
  /** Sobe o vídeo direto pro R2 e devolve a URL. Vem do painel (que tem a senha). */
  onUploadVideo: (
    file: File,
    onProgress: (pct: number) => void,
  ) => Promise<string>
}

export const EditEmpDrawer = ({
  emp,
  onClose,
  onSave,
  onUploadVideo,
}: EditEmpDrawerProps) => {
  const [draft, setDraft] = useState<PainelEmp>({ ...emp })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [videoPct, setVideoPct] = useState(0)
  const [uploadingVideo, setUploadingVideo] = useState(false)

  const enviarVideo = async (file: File | null) => {
    if (!file) return
    setError(null)
    setVideoPct(0)
    setUploadingVideo(true)
    try {
      const url = await onUploadVideo(file, setVideoPct)
      setDraft((d) => ({ ...d, video: url }))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro no upload do vídeo.')
    } finally {
      setUploadingVideo(false)
    }
  }

  const salvar = async () => {
    setSaving(true)
    setError(null)
    try {
      await onSave(draft)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao salvar.')
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Fechar"
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
      />
      <div className="relative w-full max-w-[520px] h-full bg-white shadow-xl flex flex-col animate-[slideIn_.2s_ease-out]">
        <div className="h-[64px] flex items-center justify-between px-6 border-b border-[#f0f0f0] flex-shrink-0">
          <div className="min-w-0">
            <h2 className="text-[16px] font-bold truncate">{emp.nome}</h2>
            <p className="text-[11px] text-[#9a9a9a]">
              Editando — salva no banco e já vale no site
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[#f2f2f2]"
            aria-label="Fechar"
          >
            <CloseIcon className="w-5 h-5 text-[#6a6a6a]" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-5">
          {/* Foto do card — pedido Ygor 04/08/2026: "deixar no painel adm a
              opção de trocar a imagem do card". A escolha automática
              (`imageScore`) acerta na maioria, mas às vezes pega uma foto pior
              que a que a Abyara quer mostrar na listagem. */}
          <div className="rounded-2xl border border-[#ececec] p-4 flex flex-col gap-3">
            <p className="text-[13px] font-bold text-[#3a3a3a]">
              Foto do card
            </p>
            {draft.capaUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={draft.capaUrl}
                alt="Prévia da foto do card"
                className="w-full rounded-xl border border-[#ececec] object-cover max-h-44"
              />
            ) : (
              <p className="text-[12px] text-[#8a8a8a]">
                Automática — o site escolhe a melhor foto de fachada.
              </p>
            )}
            <Field
              label="Link da foto"
              hint="cole a URL de uma foto já enviada"
            >
              <input
                className={inputCls}
                value={draft.capaUrl ?? ''}
                maxLength={500}
                onChange={(e) =>
                  setDraft({ ...draft, capaUrl: e.target.value })
                }
                placeholder="https://... (vazio = automática)"
              />
            </Field>
            <p className="text-[11px] text-[#8a8a8a]">
              Para enviar uma foto nova, use a aba Fotos — ela devolve o link
              para colar aqui. Deixe vazio para voltar à escolha automática.
            </p>
          </div>

          {/* Vídeo do empreendimento. Diferente da foto: o arquivo vai DIRETO
              pro armazenamento (não passa pelo servidor), por isso aceita
              arquivo grande sem travar o painel. */}
          <div className="rounded-2xl border border-[#ececec] p-4 flex flex-col gap-3">
            <p className="text-[13px] font-bold text-[#3a3a3a]">
              Vídeo do empreendimento
            </p>

            {draft.video ? (
              <>
                {/* biome-ignore lint/a11y/useMediaCaption: vídeo do anúncio, sem faixa de legenda */}
                <video
                  src={draft.video}
                  controls
                  preload="metadata"
                  className="w-full rounded-xl bg-black max-h-44"
                />
                <button
                  type="button"
                  onClick={() => setDraft({ ...draft, video: '' })}
                  className="self-start text-[12px] font-medium px-3 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                >
                  Remover vídeo
                </button>
              </>
            ) : uploadingVideo ? (
              <div className="flex flex-col gap-1.5">
                <div className="h-2 rounded-full bg-[#f0f0f0] overflow-hidden">
                  <div
                    className="h-full bg-[#298ee6] transition-all"
                    style={{ width: `${videoPct}%` }}
                  />
                </div>
                <span className="text-[12px] text-[#5a5a5a]">
                  Enviando vídeo… {videoPct}%
                  {videoPct === 100 && ' (finalizando)'}
                </span>
              </div>
            ) : (
              <>
                <label className="inline-block w-fit cursor-pointer text-[13px] rounded-xl border border-dashed border-[#d8d8d8] px-4 py-2 hover:border-[#298ee6]">
                  + Enviar vídeo
                  <input
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime"
                    className="hidden"
                    onChange={(e) => enviarVideo(e.target.files?.[0] ?? null)}
                  />
                </label>
                <p className="text-[11px] text-[#8a8a8a]">
                  MP4, WebM ou MOV — até 100MB (≈4 a 7 min em 1080p). Vídeo
                  direto do celular costuma passar do limite: exporte em 1080p
                  antes de subir.
                </p>
              </>
            )}
          </div>

          <div className="rounded-2xl border border-[#e3f0fd] bg-[#f4f9fe] p-4 flex flex-col gap-3">
            <p className="text-[13px] font-bold text-[#1f6fc0]">
              Destaque do banner
            </p>
            <Field label="Preço em destaque" hint="curto, só o valor">
              <input
                className={inputCls}
                value={draft.destaquePreco}
                maxLength={MAX_DESTAQUE_PRECO}
                onChange={(e) =>
                  setDraft({ ...draft, destaquePreco: e.target.value })
                }
                placeholder="Ex.: A partir de R$ 890 mil"
              />
            </Field>
            <Field
              label="Texto livre"
              hint={`${draft.destaqueTexto.length}/${MAX_DESTAQUE_TEXTO}`}
            >
              <input
                className={inputCls}
                value={draft.destaqueTexto}
                maxLength={MAX_DESTAQUE_TEXTO}
                onChange={(e) =>
                  setDraft({ ...draft, destaqueTexto: e.target.value })
                }
                placeholder="Ex.: Últimas unidades com vista pro parque"
              />
            </Field>
            <p className="text-[11px] text-[#8a8a8a]">
              Deixe os dois vazios para não mostrar destaque no banner.
            </p>
          </div>

          <Field label="Descrição">
            <textarea
              className={`${inputCls} min-h-[140px] resize-y`}
              value={draft.descricao}
              onChange={(e) =>
                setDraft({ ...draft, descricao: e.target.value })
              }
              placeholder="Descrição do empreendimento…"
            />
          </Field>

          <Field label="Características do condomínio" hint="Enter adiciona">
            <ChipsEditor
              values={draft.caracteristicas}
              onChange={(caracteristicas) =>
                setDraft({ ...draft, caracteristicas })
              }
              placeholder="Ex.: Piscina"
            />
          </Field>

          <Field label="Características do imóvel (unidade)" hint="Enter adiciona">
            <ChipsEditor
              values={draft.caracteristicasImovel}
              onChange={(caracteristicasImovel) =>
                setDraft({ ...draft, caracteristicasImovel })
              }
              placeholder="Ex.: Varanda gourmet"
            />
          </Field>
        </div>

        <div className="flex-shrink-0 border-t border-[#f0f0f0] p-4 flex items-center justify-end gap-2">
          {error && (
            <p className="text-[13px] text-[#c0392b] mr-auto">{error}</p>
          )}
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-xl px-4 py-2.5 text-[14px] font-semibold text-[#5a5a5a] hover:bg-[#f2f2f2] transition-colors disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={salvar}
            disabled={saving}
            className="rounded-xl bg-[#298ee6] hover:bg-[#2180d0] text-white px-5 py-2.5 text-[14px] font-semibold transition-colors disabled:opacity-60"
          >
            {saving ? 'Salvando…' : 'Salvar no banco'}
          </button>
        </div>
      </div>
    </div>
  )
}
