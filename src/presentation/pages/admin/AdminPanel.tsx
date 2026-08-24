'use client'
import { getTenantConfig } from '@/infra/config/tenant'
import { slugifyName } from '@/infra/converters/AbyaraPropertyConverter'
import { Logo } from '@/presentation/components/Logo/Logo'
import { useCallback, useEffect, useRef, useState } from 'react'
import { EditEmpDrawer } from './components/EditEmpDrawer'
import {
  type FeaturedItem,
  type PainelBairro,
  type PainelBanner,
  type PainelDepoimento,
  type PainelEmp,
  type PainelSiteEmp,
  painelBairros,
  painelBanner,
  painelCreateEmp,
  painelDeleteSiteEmp,
  painelDepoimentos,
  painelDestaques,
  painelFotos,
  painelList,
  painelListSiteEmps,
  painelSave,
  painelSaveBanner,
  painelSaveDepoimentos,
  painelSaveDestaques,
  painelUpdateSiteEmp,
  painelUpload,
  painelUploadVideo,
} from './painelApi'

// Região → cidade + zona (afeta badge e roteamento do lead pro Sigavi).
const REGIOES: Record<string, { cidade: string; zona: string }> = {
  'São Paulo': { cidade: 'São Paulo', zona: '' },
  ABC: { cidade: 'Santo André', zona: 'ABC' },
  'Rio de Janeiro': { cidade: 'Rio de Janeiro', zona: 'Rio de Janeiro' },
}

/** Volta de zona (salva no doc) pra região (chave do select) — pra reabrir a
 *  edição de um empreendimento só-site com a região certa já marcada. */
function regiaoFromZona(zona: string): string {
  if (zona === 'ABC') return 'ABC'
  if (zona === 'Rio de Janeiro') return 'Rio de Janeiro'
  return 'São Paulo'
}

/**
 * Painel administrativo.
 *
 * A seção "Empreendimentos" é REAL: login por senha (PAINEL_SENHA no server) →
 * lista a coleção `conteudo` e edita descrição/características/destaque do
 * banner — salvar vale no site na hora. As demais seções (fotos, bairros,
 * visão geral) continuam demonstração (só front) até a próxima fase.
 */

// ─────────────────────────── ícones (inline, sem dep) ───────────────────────
type IconProps = { className?: string }
const I = {
  grid: (p: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" className={p.className}>
      <path
        d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  ),
  building: (p: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" className={p.className}>
      <path
        d="M4 21V6l8-3 8 3v15M4 21h16M9 9h.01M15 9h.01M9 13h.01M15 13h.01M10 21v-4h4v4"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  photo: (p: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" className={p.className}>
      <rect
        x="3"
        y="4"
        width="18"
        height="16"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <circle
        cx="8.5"
        cy="9.5"
        r="1.5"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M4 17l5-5 4 4 3-3 4 4"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  star: (p: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" className={p.className}>
      <path
        d="M12 3l2.7 5.5 6 .9-4.3 4.2 1 6L12 17l-5.4 2.8 1-6L3.3 9.4l6-.9z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  ),
  pin: (p: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" className={p.className}>
      <path
        d="M12 21s7-6.3 7-11a7 7 0 10-14 0c0 4.7 7 11 7 11z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.7" />
    </svg>
  ),
  plus: (p: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" className={p.className}>
      <path
        d="M12 5v14M5 12h14"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  ),
  search: (p: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" className={p.className}>
      <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.7" />
      <path
        d="M20 20l-3.2-3.2"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  ),
  upload: (p: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" className={p.className}>
      <path
        d="M12 16V4m0 0L8 8m4-4l4 4M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  trash: (p: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" className={p.className}>
      <path
        d="M4 7h16M9 7V5a1 1 0 011-1h4a1 1 0 011 1v2M6 7l1 13a1 1 0 001 1h8a1 1 0 001-1l1-13"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  close: (p: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" className={p.className}>
      <path
        d="M6 6l12 12M18 6L6 18"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  ),
}

type Section =
  | 'overview'
  | 'empreendimentos'
  | 'fotos'
  | 'destaques'
  | 'bairros'

// ─────────────────────────── componentes menores ────────────────────────────
const Field = ({
  label,
  children,
}: { label: string; children: React.ReactNode }) => (
  <div className="flex flex-col gap-1.5">
    <span className="text-[13px] font-semibold text-[#3a3a3a] font-manrope">
      {label}
    </span>
    {children}
  </div>
)
const inputCls =
  'w-full rounded-xl border border-[#dcdcdc] bg-white px-3.5 py-2.5 text-[14px] text-[#1a1a1a] font-manrope outline-none focus:border-[#298ee6] transition-colors placeholder:text-[#b0b0b0]'

const SENHA_KEY = 'painel-senha'

// ─────────────────────────── painel ─────────────────────────────────────────
export const AdminPanel = () => {
  const [section, setSection] = useState<Section>('overview')
  const [query, setQuery] = useState('')
  const [drawer, setDrawer] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  // ── Empreendimentos REAIS (coleção `conteudo` via BFF, com senha) ──
  const [senha, setSenha] = useState('')
  const [senhaInput, setSenhaInput] = useState('')
  const [authed, setAuthed] = useState(false)
  const [emps, setEmps] = useState<PainelEmp[]>([])
  const [loginState, setLoginState] = useState<'idle' | 'loading' | string>(
    'idle',
  )
  const [editing, setEditing] = useState<PainelEmp | null>(null)

  // ── Empreendimentos criados DIRETO no painel (coleção `empreendimentos_site`,
  // não entram em /api/painel/empreendimentos). Sem isto o painel nunca mostrava
  // o que acabou de ser cadastrado, mesmo já valendo no site.
  const [siteEmps, setSiteEmps] = useState<PainelSiteEmp[]>([])
  const carregarSiteEmps = async (s: string) => {
    try {
      setSiteEmps(await painelListSiteEmps(s))
    } catch {
      setSiteEmps([])
    }
  }

  // ── Bairros REAIS (agregados do catálogo via BFF, com senha) ──
  const [bairros, setBairros] = useState<PainelBairro[]>([])
  const [bairrosState, setBairrosState] = useState<
    'idle' | 'loading' | 'loaded' | 'error'
  >('idle')

  const carregarBairros = async (s: string) => {
    setBairrosState('loading')
    try {
      setBairros(await painelBairros(s))
      setBairrosState('loaded')
    } catch {
      setBairrosState('error')
    }
  }

  // ── Destaques da home (carrossel real, salvo no banco) ──
  const [destaques, setDestaques] = useState<FeaturedItem[]>([])
  const [savingDestaques, setSavingDestaques] = useState(false)

  const carregarDestaques = async (s: string) => {
    try {
      setDestaques(await painelDestaques(s))
    } catch {
      /* deixa vazio — o painel ainda edita e salva */
    }
  }

  // Fotos por empreendimento, buscadas SOB DEMANDA (só de quem está ligado no
  // destaque). Pedir as dos 107 de uma vez só pra mostrar 20 miniaturas de um
  // card aberto seria payload jogado fora. `undefined` = ainda não buscou.
  const [fotosPorNome, setFotosPorNome] = useState<Record<string, string[]>>({})

  const carregarFotos = useCallback(
    async (nome: string) => {
      if (!nome || !senha) return
      setFotosPorNome((prev) => (nome in prev ? prev : { ...prev, [nome]: [] }))
      try {
        const fotos = await painelFotos(senha, nome)
        setFotosPorNome((prev) => ({ ...prev, [nome]: fotos }))
      } catch {
        /* sem foto o card só não mostra a grade */
      }
    },
    [senha],
  )

  const toggleDestaque = (slug: string) => {
    setDestaques((prev) =>
      prev.some((d) => d.slug === slug)
        ? prev.filter((d) => d.slug !== slug)
        : [...prev, { slug, caption: '' }],
    )
  }
  const setDestaqueCaption = (slug: string, caption: string) => {
    setDestaques((prev) =>
      prev.map((d) => (d.slug === slug ? { ...d, caption } : d)),
    )
  }
  /** Escolhe a foto do slide. `image` vazio remove a escolha (volta pra capa). */
  const setDestaqueImage = (slug: string, image: string) => {
    setDestaques((prev) =>
      prev.map((d) =>
        d.slug === slug ? { ...d, image: image || undefined } : d,
      ),
    )
  }
  const salvarDestaques = async () => {
    setSavingDestaques(true)
    try {
      await painelSaveDestaques(senha, destaques)
      notify('Destaques salvos — já valem na home. ✓')
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Erro ao salvar destaques.')
    } finally {
      setSavingDestaques(false)
    }
  }

  // ── Banner da home (pedido Abyara 05/08/2026 — Ygor) ──
  const [banner, setBanner] = useState<PainelBanner | null>(null)
  const [savingBanner, setSavingBanner] = useState(false)
  const [uploadingBanner, setUploadingBanner] = useState(false)

  const carregarBanner = async (s: string) => {
    try {
      setBanner(await painelBanner(s))
    } catch {
      /* sem banner cadastrado — segue como null */
    }
  }

  const subirArteBanner = async (
    file: File,
    campo: 'imagem' | 'imagemMobile',
  ) => {
    setUploadingBanner(true)
    try {
      const [url] = await painelUpload(senha, [file], 'banner')
      setBanner((b) => ({
        imagem: campo === 'imagem' ? url : (b?.imagem ?? ''),
        imagemMobile: campo === 'imagemMobile' ? url : b?.imagemMobile,
        link: b?.link ?? '',
        alt: b?.alt ?? '',
        ativo: b?.ativo ?? true,
      }))
      notify('Arte enviada. Clique em Salvar banner pra publicar.')
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Erro ao enviar a arte.')
    } finally {
      setUploadingBanner(false)
    }
  }

  const salvarBanner = async () => {
    setSavingBanner(true)
    try {
      await painelSaveBanner(senha, banner)
      notify(
        banner
          ? 'Banner salvo — já vale na home. ✓'
          : 'Banner removido da home.',
      )
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Erro ao salvar o banner.')
    } finally {
      setSavingBanner(false)
    }
  }

  // ── Depoimentos da home (pedido Abyara 05/08/2026 — Ygor) ──
  const [depoimentos, setDepoimentos] = useState<PainelDepoimento[]>([])
  const [savingDepoimentos, setSavingDepoimentos] = useState(false)

  const carregarDepoimentos = async (s: string) => {
    try {
      setDepoimentos(await painelDepoimentos(s))
    } catch {
      /* nenhum cadastrado — segue com a lista vazia */
    }
  }

  const addDepoimento = () =>
    setDepoimentos((d) => [...d, { nome: '', texto: '', contexto: '' }])

  const setDepoimentoCampo = (
    i: number,
    campo: keyof PainelDepoimento,
    valor: string,
  ) =>
    setDepoimentos((d) =>
      d.map((dep, idx) => (idx === i ? { ...dep, [campo]: valor } : dep)),
    )

  const removerDepoimento = (i: number) =>
    setDepoimentos((d) => d.filter((_, idx) => idx !== i))

  const salvarDepoimentos = async () => {
    // O servidor descarta depoimento sem nome ou sem texto — avisa antes de
    // salvar, pra pessoa não achar que perdeu o que digitou.
    const incompletos = depoimentos.filter(
      (d) => !d.nome.trim() || !d.texto.trim(),
    ).length
    if (incompletos > 0) {
      notify(
        `${incompletos} depoimento(s) sem nome ou sem texto não serão salvos.`,
      )
    }
    setSavingDepoimentos(true)
    try {
      await painelSaveDepoimentos(senha, depoimentos)
      const validos = depoimentos.filter(
        (d) => d.nome.trim() && d.texto.trim(),
      ).length
      setDepoimentos(depoimentos.filter((d) => d.nome.trim() && d.texto.trim()))
      notify(
        validos > 0
          ? `${validos} depoimento(s) salvos — já valem na home. ✓`
          : 'Nenhum depoimento — a seção não aparece na home.',
      )
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Erro ao salvar os depoimentos.')
    } finally {
      setSavingDepoimentos(false)
    }
  }

  const login = async (s: string) => {
    setLoginState('loading')
    try {
      const items = await painelList(s)
      setEmps(items)
      setSenha(s)
      setAuthed(true)
      setLoginState('idle')
      sessionStorage.setItem(SENHA_KEY, s)
      carregarBairros(s)
      carregarDestaques(s)
      carregarBanner(s)
      carregarDepoimentos(s)
      carregarSiteEmps(s)
    } catch (e) {
      sessionStorage.removeItem(SENHA_KEY)
      setLoginState(e instanceof Error ? e.message : 'Erro ao entrar.')
    }
  }

  // Reaproveita a senha da sessão (sobrevive a F5, morre ao fechar a aba).
  // biome-ignore lint/correctness/useExhaustiveDependencies: roda só no mount
  useEffect(() => {
    const stored = sessionStorage.getItem(SENHA_KEY)
    if (stored) login(stored)
  }, [])

  const salvarEdicao = async (emp: PainelEmp) => {
    await painelSave(senha, emp)
    setEmps((prev) => prev.map((e) => (e.nome === emp.nome ? emp : e)))
    setEditing(null)
    notify('Salvo no banco — já vale no site. ✓')
  }

  // form do "adicionar empreendimento" (agora salva de verdade — só-site)
  const [form, setForm] = useState({
    nome: '',
    incorporador: '',
    bairro: '',
    regiao: 'São Paulo',
    endereco: '',
    tipo: 'Apartamento',
    quartos: '',
    area: '',
    vagas: '',
    preco: '',
    entrega: '',
    descricao: '',
  })
  const [feats, setFeats] = useState<string[]>([])
  const [featInput, setFeatInput] = useState('')
  const [photos, setPhotos] = useState<
    { name: string; url: string; file: File }[]
  >([])
  const [saving, setSaving] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  // null = criando um novo (POST); id = editando um só-site existente (PUT).
  const [editingSiteEmpId, setEditingSiteEmpId] = useState<string | null>(null)
  // Fotos já salvas no R2 (URLs) — mantidas ao editar, a menos que removidas
  // aqui; `photos` acima é só o que for enviado de novo.
  const [existingFotos, setExistingFotos] = useState<string[]>([])

  /** Abre o drawer pré-preenchido pra editar um empreendimento só-site. */
  const abrirEdicaoSite = (e: PainelSiteEmp) => {
    setForm({
      nome: e.nome,
      incorporador: e.incorporador,
      bairro: e.bairro,
      regiao: regiaoFromZona(e.zona),
      endereco: e.endereco,
      tipo: e.tipo || 'Apartamento',
      quartos: e.quartos,
      area: e.area,
      vagas: e.vagas,
      preco: e.preco,
      entrega: e.entrega,
      descricao: e.descricao,
    })
    setFeats(e.caracteristicas)
    setFeatInput('')
    setPhotos([])
    setExistingFotos(e.fotos)
    setEditingSiteEmpId(e.id)
    setSection('empreendimentos')
    setDrawer(true)
  }

  const removerFotoExistente = (url: string) => {
    setExistingFotos((f) => f.filter((u) => u !== url))
  }

  const deletarSiteEmp = async (e: PainelSiteEmp) => {
    if (!window.confirm(`Apagar "${e.nome}"? Some do site imediatamente.`))
      return
    try {
      await painelDeleteSiteEmp(senha, e.id)
      setDestaques((prev) => prev.filter((d) => d.slug !== e.id))
      await carregarSiteEmps(senha)
      notify('Empreendimento apagado. ✓')
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erro ao apagar.')
    }
  }

  // Seção "Fotos" avulsa (upload solto pro R2 → devolve URLs copiáveis).
  const avulsoRef = useRef<HTMLInputElement>(null)
  const [avulsoUrls, setAvulsoUrls] = useState<string[]>([])
  const [avulsoBusy, setAvulsoBusy] = useState(false)
  const [avulsoErr, setAvulsoErr] = useState('')

  const notify = (m: string) => {
    setToast(m)
    setTimeout(() => setToast(null), 2600)
  }

  const addPhotos = (files: FileList | null) => {
    if (!files) return
    const next = Array.from(files).map((f) => ({
      name: f.name,
      url: URL.createObjectURL(f),
      file: f,
    }))
    setPhotos((p) => [...p, ...next])
  }

  const uploadAvulso = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    if (!authed) {
      notify('Entre no painel (aba Empreendimentos) para enviar fotos.')
      return
    }
    setAvulsoErr('')
    setAvulsoBusy(true)
    try {
      const urls = await painelUpload(senha, Array.from(files), 'geral')
      setAvulsoUrls((u) => [...urls, ...u])
    } catch (e) {
      setAvulsoErr(e instanceof Error ? e.message : 'Falha no upload.')
    } finally {
      setAvulsoBusy(false)
    }
  }

  const resetForm = () => {
    setForm({
      nome: '',
      incorporador: '',
      bairro: '',
      regiao: 'São Paulo',
      endereco: '',
      tipo: 'Apartamento',
      quartos: '',
      area: '',
      vagas: '',
      preco: '',
      entrega: '',
      descricao: '',
    })
    setFeats([])
    setFeatInput('')
    setPhotos([])
    setExistingFotos([])
    setEditingSiteEmpId(null)
  }

  // Cria OU edita o empreendimento DE VERDADE (só-site): sobe fotos novas pro R2,
  // mantém as existentes (menos as removidas), grava o doc — vale no site na hora.
  const salvar = async () => {
    if (!form.nome.trim()) {
      notify('Dê um nome ao empreendimento.')
      return
    }
    if (!authed) {
      notify('Entre no painel (aba Empreendimentos) para cadastrar.')
      return
    }
    setSaving(true)
    try {
      const slug = editingSiteEmpId || slugifyName(form.nome)
      let novasFotos: string[] = []
      if (photos.length > 0) {
        novasFotos = await painelUpload(
          senha,
          photos.map((p) => p.file),
          slug,
        )
      }
      const fotos = [...existingFotos, ...novasFotos]
      const { cidade, zona } = REGIOES[form.regiao] ?? REGIOES['São Paulo']
      // Característica digitada mas não confirmada com Enter — inclui mesmo assim
      // (senão some silenciosamente ao salvar).
      const pendente = featInput.trim()
      const caracteristicas =
        pendente && !feats.includes(pendente) ? [...feats, pendente] : feats
      const payload = {
        nome: form.nome.trim(),
        incorporador: form.incorporador,
        bairro: form.bairro,
        cidade,
        zona,
        endereco: form.endereco,
        tipo: form.tipo,
        quartos: form.quartos,
        area: form.area,
        vagas: form.vagas,
        preco: form.preco,
        entrega: form.entrega,
        descricao: form.descricao,
        caracteristicas,
        fotos,
      }
      if (editingSiteEmpId) {
        await painelUpdateSiteEmp(senha, editingSiteEmpId, payload)
        notify('Empreendimento atualizado — já vale no site. ✓')
      } else {
        await painelCreateEmp(senha, payload)
        notify('Empreendimento criado — já aparece no site. ✓')
      }
      setDrawer(false)
      resetForm()
      carregarSiteEmps(senha)
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Erro ao salvar empreendimento.')
    } finally {
      setSaving(false)
    }
  }

  // Lista combinada pro painel: conteudo (SDR, editável via EditEmpDrawer) +
  // só-site (criado aqui, editável reabrindo o mesmo drawer de cadastro). Usada
  // na tabela de Empreendimentos e no toggle de Destaques — sem isto os só-site
  // nunca apareciam em nenhuma das duas.
  const allEmpRows = [
    ...emps.map((e) => ({
      key: e.nome,
      slug: slugifyName(e.nome),
      nome: e.nome,
      descricao: e.descricao,
      caracteristicas: e.caracteristicas,
      caracteristicasImovel: e.caracteristicasImovel,
      destaquePreco: e.destaquePreco,
      destaqueTexto: e.destaqueTexto,
      soSite: false as const,
      original: e,
      site: null,
    })),
    ...siteEmps.map((e) => ({
      key: `site:${e.id}`,
      slug: e.id,
      nome: e.nome,
      descricao: e.descricao,
      caracteristicas: e.caracteristicas,
      caracteristicasImovel: e.caracteristicasImovel,
      destaquePreco: '',
      destaqueTexto: '',
      soSite: true as const,
      original: null,
      site: e,
    })),
  ]

  // Busca as fotos de quem está ligado no destaque — inclusive dos que já vieram
  // ligados do banco ao abrir o painel, não só de quem a pessoa liga agora.
  // `carregarFotos` ignora nome já buscado, então isto não repete chamada.
  const slugsDestacados = destaques.map((d) => d.slug).join('|')
  // biome-ignore lint/correctness/useExhaustiveDependencies: allEmpRows é recriado a cada render; a chave estável é slugsDestacados
  useEffect(() => {
    if (!authed) return
    for (const d of destaques) {
      const nome = allEmpRows.find((e) => e.slug === d.slug)?.nome
      if (nome && !(nome in fotosPorNome)) carregarFotos(nome)
    }
  }, [authed, slugsDestacados, emps.length, siteEmps.length, carregarFotos])

  const nav: {
    key: Section
    label: string
    icon: (p: IconProps) => React.ReactNode
  }[] = [
    { key: 'overview', label: 'Visão geral', icon: I.grid },
    { key: 'empreendimentos', label: 'Empreendimentos', icon: I.building },
    { key: 'fotos', label: 'Fotos', icon: I.photo },
    { key: 'destaques', label: 'Destaques da home', icon: I.star },
    { key: 'bairros', label: 'Bairros', icon: I.pin },
  ]

  const { branding } = getTenantConfig()

  return (
    <div className="min-h-screen bg-[#f6f7f9] font-manrope text-[#1a1a1a] flex">
      {/* Sidebar */}
      <aside className="hidden md:flex w-[248px] flex-shrink-0 flex-col border-r border-[#e8e8e8] bg-white">
        {/* Logo do TENANT (o <Logo> resolve asset ou wordmark). Estava fixo em
            /abyara-30-navy.png com alt "Abyara": o painel de qualquer tenant
            abria com a marca da Abyara no topo. */}
        <div className="h-[68px] flex items-center px-6 border-b border-[#f0f0f0]">
          <Logo variant="dark" size="lg" />
        </div>
        <nav className="flex-1 p-3 flex flex-col gap-1">
          {nav.map((n) => {
            const active = section === n.key
            return (
              <button
                key={n.key}
                type="button"
                onClick={() => setSection(n.key)}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[14px] font-medium transition-colors ${active ? 'bg-[#298ee6] text-white' : 'text-[#4a4a4a] hover:bg-[#f2f6fb]'}`}
              >
                <n.icon className="w-[18px] h-[18px]" />
                {n.label}
              </button>
            )
          })}
        </nav>
        <div className="p-4 border-t border-[#f0f0f0]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-[#298ee6] text-white grid place-items-center text-[13px] font-bold">
              {branding.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-semibold truncate">
                Admin {branding.name}
              </p>
              {/* E-mail só se o tenant tiver um cadastrado. Antes era o literal
                  "admin@abyara.com.br", que nem existe — placeholder passando
                  por endereço real de contato. */}
              {branding.email && (
                <p className="text-[11px] text-[#9a9a9a] truncate">
                  {branding.email}
                </p>
              )}
            </div>
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="h-[68px] flex items-center justify-between px-5 sm:px-8 border-b border-[#e8e8e8] bg-white">
          <div className="flex items-center gap-3">
            <h1 className="text-[18px] font-bold">
              {nav.find((n) => n.key === section)?.label}
            </h1>
            {authed ? (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#dcf5e7] text-[#1f9d57] border border-[#bfe9d2]">
                conectado ao banco
              </span>
            ) : (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#fff3cd] text-[#8a6d1a] border border-[#f2e4b0]">
                modo demonstração
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              resetForm()
              setSection('empreendimentos')
              setDrawer(true)
            }}
            className="hidden sm:flex items-center gap-2 rounded-xl bg-[#298ee6] hover:bg-[#2180d0] text-white px-4 py-2.5 text-[14px] font-semibold transition-colors"
          >
            <I.plus className="w-[18px] h-[18px]" />
            Adicionar empreendimento
          </button>
        </header>

        <main className="flex-1 p-5 sm:p-8 overflow-y-auto">
          {section === 'overview' && (
            <div className="flex flex-col gap-6">
              {!authed && (
                <div className="rounded-2xl bg-white border border-[#ececec] p-6 text-[14px] text-[#5a5a5a] max-w-md">
                  Entre no painel (aba{' '}
                  <button
                    type="button"
                    onClick={() => setSection('empreendimentos')}
                    className="font-semibold text-[#298ee6] hover:underline"
                  >
                    Empreendimentos
                  </button>
                  ) para ver os números reais da carteira.
                </div>
              )}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  {
                    label: 'Empreendimentos',
                    value: authed ? allEmpRows.length : '—',
                    hint:
                      authed && siteEmps.length > 0
                        ? `${emps.length} do catálogo + ${siteEmps.length} só-site`
                        : 'com conteúdo no site',
                  },
                  {
                    label: 'Bairros na carteira',
                    value:
                      authed && bairrosState === 'loaded'
                        ? bairros.length
                        : '—',
                    hint: 'agregado do catálogo',
                  },
                  {
                    label: 'Bairros com Google',
                    value:
                      authed && bairrosState === 'loaded'
                        ? bairros.filter((b) => b.google).length
                        : '—',
                    hint: 'dado do Places em cache',
                  },
                  {
                    label: 'Em destaque na home',
                    value: authed ? destaques.length : '—',
                    hint: 'no carrossel',
                  },
                ].map((c) => (
                  <div
                    key={c.label}
                    className="rounded-2xl bg-white border border-[#ececec] p-5"
                  >
                    <p className="text-[13px] text-[#8a8a8a] font-medium">
                      {c.label}
                    </p>
                    <p className="text-[28px] font-extrabold mt-1 leading-none">
                      {c.value}
                    </p>
                    <p className="text-[12px] text-[#a0a0a0] mt-1.5">
                      {c.hint}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {section === 'empreendimentos' && !authed && (
            <div className="max-w-sm mx-auto mt-10 rounded-2xl bg-white border border-[#ececec] p-6 flex flex-col gap-4">
              <div>
                <h2 className="text-[16px] font-bold">Entrar no painel</h2>
                <p className="text-[13px] text-[#8a8a8a] mt-1">
                  Digite a senha para listar e editar os empreendimentos
                  cadastrados (salva direto no banco do site).
                </p>
              </div>
              <form
                className="flex flex-col gap-3"
                onSubmit={(e) => {
                  e.preventDefault()
                  if (senhaInput.trim()) login(senhaInput.trim())
                }}
              >
                <input
                  type="password"
                  className={inputCls}
                  value={senhaInput}
                  onChange={(e) => setSenhaInput(e.target.value)}
                  placeholder="Senha do painel"
                  autoComplete="current-password"
                />
                <button
                  type="submit"
                  disabled={loginState === 'loading' || !senhaInput.trim()}
                  className="rounded-xl bg-[#298ee6] hover:bg-[#2180d0] text-white px-5 py-2.5 text-[14px] font-semibold transition-colors disabled:opacity-60"
                >
                  {loginState === 'loading' ? 'Entrando…' : 'Entrar'}
                </button>
                {loginState !== 'idle' && loginState !== 'loading' && (
                  <p className="text-[13px] text-[#c0392b]">{loginState}</p>
                )}
              </form>
            </div>
          )}

          {section === 'empreendimentos' && authed && (
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <div className="relative flex-1 max-w-md">
                  <I.search className="w-[18px] h-[18px] text-[#a0a0a0] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Buscar empreendimento…"
                    className={`${inputCls} pl-10`}
                  />
                </div>
                <p className="text-[13px] text-[#8a8a8a] flex-shrink-0">
                  {allEmpRows.length} cadastrados
                  {siteEmps.length > 0 && ` (${siteEmps.length} só-site)`}
                </p>
              </div>
              <div className="rounded-2xl bg-white border border-[#ececec] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="text-[12px] text-[#8a8a8a] border-b border-[#f0f0f0]">
                        <th className="font-semibold px-5 py-3">Nome</th>
                        <th className="font-semibold px-5 py-3">Descrição</th>
                        <th className="font-semibold px-5 py-3">
                          Características
                        </th>
                        <th className="font-semibold px-5 py-3">
                          Destaque no banner
                        </th>
                        <th className="px-5 py-3" />
                      </tr>
                    </thead>
                    <tbody>
                      {allEmpRows
                        .filter((e) =>
                          e.nome.toLowerCase().includes(query.toLowerCase()),
                        )
                        .map((e) => (
                          <tr
                            key={e.key}
                            className="border-b border-[#f5f5f5] last:border-0 hover:bg-[#fafbfc]"
                          >
                            <td className="px-5 py-3.5 text-[14px] font-semibold">
                              {e.nome}
                              {e.soSite && (
                                <span className="ml-2 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#eef4fb] text-[#1f6fc0]">
                                  só-site
                                </span>
                              )}
                            </td>
                            <td className="px-5 py-3.5 text-[14px] text-[#5a5a5a]">
                              {e.descricao ? '✓' : '—'}
                            </td>
                            <td className="px-5 py-3.5 text-[14px] text-[#5a5a5a]">
                              {e.caracteristicas.length} cond. ·{' '}
                              {e.caracteristicasImovel.length} unid.
                            </td>
                            <td className="px-5 py-3.5 text-[14px] text-[#5a5a5a]">
                              {e.destaquePreco || e.destaqueTexto ? (
                                <span className="text-[12px] font-semibold px-2.5 py-1 rounded-full bg-[#e3f0fd] text-[#1f6fc0]">
                                  ativo
                                </span>
                              ) : (
                                '—'
                              )}
                            </td>
                            <td className="px-5 py-3.5 text-right whitespace-nowrap">
                              {e.original ? (
                                <button
                                  type="button"
                                  onClick={() => setEditing(e.original)}
                                  className="text-[13px] font-semibold text-[#298ee6] hover:bg-[#eef4fb] rounded-lg px-3 py-1.5 transition-colors"
                                >
                                  Editar
                                </button>
                              ) : e.site ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => abrirEdicaoSite(e.site!)}
                                    className="text-[13px] font-semibold text-[#298ee6] hover:bg-[#eef4fb] rounded-lg px-3 py-1.5 transition-colors"
                                  >
                                    Editar
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => deletarSiteEmp(e.site!)}
                                    className="text-[13px] font-semibold text-[#c0392b] hover:bg-[#fdeceb] rounded-lg px-3 py-1.5 transition-colors"
                                  >
                                    Excluir
                                  </button>
                                </>
                              ) : null}
                            </td>
                          </tr>
                        ))}
                      {allEmpRows.filter((e) =>
                        e.nome.toLowerCase().includes(query.toLowerCase()),
                      ).length === 0 && (
                        <tr>
                          <td
                            colSpan={5}
                            className="px-5 py-10 text-center text-[14px] text-[#9a9a9a]"
                          >
                            Nenhum empreendimento encontrado.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {section === 'fotos' && (
            <div className="flex flex-col gap-5">
              <button
                type="button"
                onClick={() => avulsoRef.current?.click()}
                disabled={avulsoBusy}
                className="rounded-2xl border-2 border-dashed border-[#cfe0f0] bg-[#f4f9fe] hover:bg-[#eaf4fd] transition-colors p-10 flex flex-col items-center gap-2 text-center disabled:opacity-60"
              >
                <I.upload className="w-8 h-8 text-[#298ee6]" />
                <p className="text-[15px] font-semibold text-[#1a1a1a]">
                  {avulsoBusy ? 'Enviando…' : 'Clique para enviar fotos pro R2'}
                </p>
                <p className="text-[13px] text-[#8a8a8a]">
                  JPG, PNG ou WEBP — até 10MB cada. Devolve a URL pública.
                </p>
              </button>
              <input
                ref={avulsoRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                className="hidden"
                onChange={(e) => uploadAvulso(e.target.files)}
              />
              {avulsoErr && (
                <p className="text-[13px] text-[#c0392b]">{avulsoErr}</p>
              )}
              {avulsoUrls.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                  {avulsoUrls.map((url) => (
                    <div
                      key={url}
                      className="relative rounded-xl overflow-hidden border border-[#ececec] aspect-[4/3] bg-[#f0f0f0] group"
                    >
                      <img
                        src={url}
                        alt="foto enviada"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(url)
                          notify('URL copiada. ✓')
                        }}
                        className="absolute inset-x-0 bottom-0 bg-black/60 text-white text-[11px] font-semibold py-1.5 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        Copiar URL
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {section === 'destaques' &&
            (!authed ? (
              <div className="rounded-2xl bg-white border border-[#ececec] p-6 text-[14px] text-[#5a5a5a] max-w-md">
                Entre no painel (aba{' '}
                <button
                  type="button"
                  onClick={() => setSection('empreendimentos')}
                  className="font-semibold text-[#298ee6] hover:underline"
                >
                  Empreendimentos
                </button>
                ) para escolher os destaques da home.
              </div>
            ) : (
              <div className="flex flex-col gap-4 max-w-2xl">
                {/* ── Banner da home (pedido Abyara 05/08/2026 — Ygor) ──
                    Fica aqui, junto dos destaques, porque é a mesma faixa da
                    página. Sem arte cadastrada, a home não mostra nada. */}
                <div className="rounded-2xl bg-white border border-[#ececec] p-5 flex flex-col gap-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[15px] font-semibold text-[#1a1a1a]">
                        Banner da home
                      </p>
                      <p className="text-[13px] text-[#8a8a8a] mt-0.5">
                        Aparece logo abaixo do carrossel de destaques. Sem arte
                        enviada, a home não mostra banner nenhum.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={salvarBanner}
                      disabled={savingBanner || uploadingBanner}
                      className="rounded-xl bg-[#298ee6] hover:bg-[#2180d0] text-white px-4 py-2.5 text-[14px] font-semibold transition-colors disabled:opacity-60 flex-shrink-0"
                    >
                      {savingBanner ? 'Salvando…' : 'Salvar banner'}
                    </button>
                  </div>

                  {banner?.imagem && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={banner.imagem}
                      alt="Prévia do banner"
                      className="w-full rounded-xl border border-[#ececec] object-cover"
                    />
                  )}

                  <div className="flex flex-col gap-3">
                    <Field label="Arte (desktop)">
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingBanner}
                        onChange={(ev) => {
                          const f = ev.target.files?.[0]
                          if (f) subirArteBanner(f, 'imagem')
                          ev.target.value = ''
                        }}
                        className="text-[13px] text-[#5a5a5a]"
                      />
                    </Field>

                    <Field label="Arte para celular (opcional)">
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingBanner}
                        onChange={(ev) => {
                          const f = ev.target.files?.[0]
                          if (f) subirArteBanner(f, 'imagemMobile')
                          ev.target.value = ''
                        }}
                        className="text-[13px] text-[#5a5a5a]"
                      />
                    </Field>

                    <Field label="Link ao clicar (deixe vazio para não ser clicável)">
                      <input
                        value={banner?.link ?? ''}
                        onChange={(ev) =>
                          setBanner((b) =>
                            b ? { ...b, link: ev.target.value } : b,
                          )
                        }
                        placeholder="/busca?category=lancamentos ou https://..."
                        className={inputCls}
                      />
                    </Field>

                    <Field label="Descrição da imagem (acessibilidade)">
                      <input
                        value={banner?.alt ?? ''}
                        onChange={(ev) =>
                          setBanner((b) =>
                            b ? { ...b, alt: ev.target.value } : b,
                          )
                        }
                        placeholder="Ex.: Campanha de lançamentos na Zona Sul"
                        className={inputCls}
                      />
                    </Field>
                  </div>

                  {banner && (
                    <div className="flex items-center justify-between gap-3 border-t border-[#f5f5f5] pt-4">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            setBanner((b) =>
                              b ? { ...b, ativo: !b.ativo } : b,
                            )
                          }
                          className={`relative w-11 h-6 rounded-full transition-colors flex-shrink-0 ${banner.ativo ? 'bg-[#298ee6]' : 'bg-[#d8d8d8]'}`}
                          aria-label="Ligar ou desligar o banner"
                        >
                          <span
                            className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all ${banner.ativo ? 'left-[22px]' : 'left-0.5'}`}
                          />
                        </button>
                        <span className="text-[13px] text-[#5a5a5a]">
                          {banner.ativo
                            ? 'Aparecendo na home'
                            : 'Guardado, mas fora do ar'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setBanner(null)}
                        className="text-[13px] font-semibold text-[#c0392b] hover:underline"
                      >
                        Remover banner
                      </button>
                    </div>
                  )}

                  {uploadingBanner && (
                    <p className="text-[13px] text-[#8a8a8a]">Enviando arte…</p>
                  )}
                </div>

                {/* ── Depoimentos (pedido Abyara 05/08/2026 — Ygor) ──
                    A seção tinha 4 depoimentos INVENTADOS no código e por isso
                    estava desligada. Agora o conteúdo vem daqui: sem nenhum
                    cadastrado, a home não mostra a área. */}
                <div className="rounded-2xl bg-white border border-[#ececec] p-5 flex flex-col gap-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[15px] font-semibold text-[#1a1a1a]">
                        Depoimentos
                      </p>
                      <p className="text-[13px] text-[#8a8a8a] mt-0.5">
                        {depoimentos.length === 0
                          ? 'Nenhum cadastrado — a área não aparece na home.'
                          : `${depoimentos.length} cadastrado(s). Nome e texto são obrigatórios.`}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={salvarDepoimentos}
                      disabled={savingDepoimentos}
                      className="rounded-xl bg-[#298ee6] hover:bg-[#2180d0] text-white px-4 py-2.5 text-[14px] font-semibold transition-colors disabled:opacity-60 flex-shrink-0"
                    >
                      {savingDepoimentos ? 'Salvando…' : 'Salvar depoimentos'}
                    </button>
                  </div>

                  {depoimentos.map((d, i) => (
                    <div
                      key={`dep-${i}-${d.nome}`}
                      className="rounded-xl border border-[#ececec] p-4 flex flex-col gap-3"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-[13px] font-semibold text-[#5a5a5a]">
                          Depoimento {i + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => removerDepoimento(i)}
                          className="text-[13px] font-semibold text-[#c0392b] hover:underline"
                        >
                          Remover
                        </button>
                      </div>
                      <input
                        value={d.nome}
                        onChange={(ev) =>
                          setDepoimentoCampo(i, 'nome', ev.target.value)
                        }
                        placeholder="Nome de quem falou (obrigatório)"
                        className={inputCls}
                      />
                      <textarea
                        value={d.texto}
                        onChange={(ev) =>
                          setDepoimentoCampo(i, 'texto', ev.target.value)
                        }
                        rows={3}
                        placeholder="O depoimento, nas palavras da pessoa (obrigatório)"
                        className={`${inputCls} resize-y`}
                      />
                      <input
                        value={d.contexto ?? ''}
                        onChange={(ev) =>
                          setDepoimentoCampo(i, 'contexto', ev.target.value)
                        }
                        placeholder="Contexto, opcional (ex.: Moema · cliente desde 2019)"
                        className={inputCls}
                      />
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={addDepoimento}
                    className="self-start rounded-xl border border-[#dcdcdc] px-4 py-2.5 text-[14px] font-semibold text-[#298ee6] hover:border-[#298ee6] transition-colors"
                  >
                    + Adicionar depoimento
                  </button>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <p className="text-[13px] text-[#8a8a8a]">
                    {destaques.length} em destaque no carrossel da home. Ligue e
                    escreva a legenda que aparece embaixo do título.
                  </p>
                  <button
                    type="button"
                    onClick={salvarDestaques}
                    disabled={savingDestaques}
                    className="rounded-xl bg-[#298ee6] hover:bg-[#2180d0] text-white px-4 py-2.5 text-[14px] font-semibold transition-colors disabled:opacity-60 flex-shrink-0"
                  >
                    {savingDestaques ? 'Salvando…' : 'Salvar destaques'}
                  </button>
                </div>
                <div className="rounded-2xl bg-white border border-[#ececec] p-2">
                  {allEmpRows.length === 0 && (
                    <p className="px-4 py-6 text-[14px] text-[#9a9a9a]">
                      Nenhum empreendimento cadastrado.
                    </p>
                  )}
                  {allEmpRows.map((e) => {
                    const item = destaques.find((d) => d.slug === e.slug)
                    const on = !!item
                    return (
                      <div
                        key={e.key}
                        className="px-4 py-3.5 border-b border-[#f5f5f5] last:border-0"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-[14px] font-semibold">
                            {e.nome}
                            {e.soSite && (
                              <span className="ml-2 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#eef4fb] text-[#1f6fc0]">
                                só-site
                              </span>
                            )}
                          </p>
                          <button
                            type="button"
                            onClick={() => toggleDestaque(e.slug)}
                            className={`relative w-11 h-6 rounded-full transition-colors flex-shrink-0 ${on ? 'bg-[#298ee6]' : 'bg-[#d8d8d8]'}`}
                            aria-label="Alternar destaque"
                          >
                            <span
                              className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all ${on ? 'left-[22px]' : 'left-0.5'}`}
                            />
                          </button>
                        </div>
                        {on && (
                          <div className="mt-2.5 flex flex-col gap-3">
                            <input
                              value={item?.caption ?? ''}
                              onChange={(ev) =>
                                setDestaqueCaption(e.slug, ev.target.value)
                              }
                              maxLength={120}
                              placeholder="Legenda (aparece embaixo do título no slide)"
                              className={inputCls}
                            />

                            {/* Escolha da foto do slide SEM sair daqui (pedido do
                                Ygor 06/08: antes era Empreendimento > Editar >
                                subir imagem > trocar a principal). Sem escolha, o
                                carrossel segue usando a capa automática. */}
                            {(() => {
                              const fotos = fotosPorNome[e.nome]
                              if (fotos === undefined) {
                                return (
                                  <p className="text-[12px] text-[#9a9a9a]">
                                    Carregando fotos…
                                  </p>
                                )
                              }
                              if (fotos.length === 0) {
                                return (
                                  <p className="text-[12px] text-[#9a9a9a]">
                                    Sem foto no acervo — o slide usa a imagem
                                    padrão. Suba fotos na aba Fotos.
                                  </p>
                                )
                              }
                              return (
                                <div>
                                  <p className="text-[12px] font-medium text-[#595959] mb-1.5">
                                    Foto do slide{' '}
                                    <span className="text-[#8a8a8a] font-normal">
                                      — clique pra escolher; sem escolha usa a
                                      capa
                                    </span>
                                  </p>
                                  <div className="flex flex-wrap gap-2">
                                    {fotos.map((url, i) => {
                                      const isChosen = item?.image
                                        ? item.image === url
                                        : i === 0
                                      return (
                                        <button
                                          key={url}
                                          type="button"
                                          onClick={() =>
                                            setDestaqueImage(
                                              e.slug,
                                              isChosen && item?.image
                                                ? ''
                                                : url,
                                            )
                                          }
                                          title={
                                            isChosen
                                              ? 'Foto usada no slide'
                                              : 'Usar esta foto no slide'
                                          }
                                          className={`relative w-20 h-20 rounded-lg overflow-hidden border-2 transition-colors ${
                                            isChosen
                                              ? 'border-[#298ee6]'
                                              : 'border-transparent hover:border-[#d8d8d8]'
                                          }`}
                                        >
                                          {/* biome-ignore lint/a11y/useAltText: miniatura */}
                                          <img
                                            src={url}
                                            className="w-full h-full object-cover"
                                            alt=""
                                          />
                                          {isChosen && (
                                            <span className="absolute bottom-0 inset-x-0 bg-[#298ee6] text-white text-[10px] py-0.5 text-center font-medium">
                                              {item?.image
                                                ? 'escolhida'
                                                : 'capa'}
                                            </span>
                                          )}
                                        </button>
                                      )
                                    })}
                                  </div>
                                </div>
                              )
                            })()}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}

          {section === 'bairros' && (
            <div className="flex flex-col gap-4">
              {!authed ? (
                <div className="rounded-2xl bg-white border border-[#ececec] p-6 text-[14px] text-[#5a5a5a] max-w-md">
                  Entre no painel (aba{' '}
                  <button
                    type="button"
                    onClick={() => setSection('empreendimentos')}
                    className="font-semibold text-[#298ee6] hover:underline"
                  >
                    Empreendimentos
                  </button>
                  ) para ver os bairros reais da carteira.
                </div>
              ) : bairrosState === 'loading' ? (
                <p className="text-[14px] text-[#8a8a8a]">
                  Carregando bairros…
                </p>
              ) : bairrosState === 'error' ? (
                <div className="text-[14px] text-[#c0392b] flex items-center gap-3">
                  Não foi possível carregar os bairros.
                  <button
                    type="button"
                    onClick={() => carregarBairros(senha)}
                    className="text-[13px] font-semibold text-[#298ee6] hover:underline"
                  >
                    Tentar de novo
                  </button>
                </div>
              ) : bairros.length === 0 ? (
                <p className="text-[14px] text-[#8a8a8a]">
                  Nenhum bairro na carteira.
                </p>
              ) : (
                <>
                  <p className="text-[13px] text-[#8a8a8a]">
                    {bairros.length} bairros na carteira ·{' '}
                    {bairros.filter((b) => b.google).length} com dado do Google
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-w-4xl">
                    {bairros.map((b) => (
                      <div
                        key={b.nome}
                        className="rounded-2xl bg-white border border-[#ececec] p-5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[15px] font-bold">{b.nome}</p>
                          {b.google && (
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#dcf5e7] text-[#1f9d57] flex-shrink-0">
                              Google ✓
                            </span>
                          )}
                        </div>
                        <p className="text-[13px] text-[#8a8a8a] mt-1">
                          {b.emps}{' '}
                          {b.emps === 1 ? 'empreendimento' : 'empreendimentos'}
                        </p>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Drawer: adicionar empreendimento */}
      {drawer && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button
            type="button"
            aria-label="Fechar"
            className="absolute inset-0 bg-black/40"
            onClick={() => setDrawer(false)}
          />
          <div className="relative w-full max-w-[520px] h-full bg-white shadow-xl flex flex-col animate-[slideIn_.2s_ease-out]">
            <div className="h-[64px] flex items-center justify-between px-6 border-b border-[#f0f0f0] flex-shrink-0">
              <h2 className="text-[16px] font-bold">
                {editingSiteEmpId
                  ? 'Editar empreendimento'
                  : 'Adicionar empreendimento'}
              </h2>
              <button
                type="button"
                onClick={() => setDrawer(false)}
                className="p-1.5 rounded-lg hover:bg-[#f2f2f2]"
                aria-label="Fechar"
              >
                <I.close className="w-5 h-5 text-[#6a6a6a]" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-4">
              <Field label="Nome do empreendimento">
                <input
                  className={inputCls}
                  value={form.nome}
                  onChange={(e) => setForm({ ...form, nome: e.target.value })}
                  placeholder="Ex.: Zero11 Santa Cecília"
                />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Incorporador">
                  <input
                    className={inputCls}
                    value={form.incorporador}
                    onChange={(e) =>
                      setForm({ ...form, incorporador: e.target.value })
                    }
                  />
                </Field>
                <Field label="Entrega">
                  <input
                    className={inputCls}
                    value={form.entrega}
                    onChange={(e) =>
                      setForm({ ...form, entrega: e.target.value })
                    }
                    placeholder="Ex.: Dez/27"
                  />
                </Field>
              </div>
              <Field label="Endereço">
                <input
                  className={inputCls}
                  value={form.endereco}
                  onChange={(e) =>
                    setForm({ ...form, endereco: e.target.value })
                  }
                />
              </Field>
              <div className="grid grid-cols-3 gap-3">
                <Field label="Bairro">
                  <input
                    className={inputCls}
                    value={form.bairro}
                    onChange={(e) =>
                      setForm({ ...form, bairro: e.target.value })
                    }
                  />
                </Field>
                <Field label="Região">
                  <select
                    className={inputCls}
                    value={form.regiao}
                    onChange={(e) =>
                      setForm({ ...form, regiao: e.target.value })
                    }
                  >
                    {Object.keys(REGIOES).map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Tipo">
                  <select
                    className={inputCls}
                    value={form.tipo}
                    onChange={(e) => setForm({ ...form, tipo: e.target.value })}
                  >
                    <option>Apartamento</option>
                    <option>Studio</option>
                    <option>Cobertura</option>
                    <option>Comercial</option>
                  </select>
                </Field>
              </div>
              <div className="grid grid-cols-4 gap-3">
                <Field label="Quartos">
                  <input
                    className={inputCls}
                    value={form.quartos}
                    onChange={(e) =>
                      setForm({ ...form, quartos: e.target.value })
                    }
                  />
                </Field>
                <Field label="Área m²">
                  <input
                    className={inputCls}
                    value={form.area}
                    onChange={(e) => setForm({ ...form, area: e.target.value })}
                  />
                </Field>
                <Field label="Vagas">
                  <input
                    className={inputCls}
                    value={form.vagas}
                    onChange={(e) =>
                      setForm({ ...form, vagas: e.target.value })
                    }
                  />
                </Field>
                <Field label="Preço">
                  <input
                    className={inputCls}
                    value={form.preco}
                    onChange={(e) =>
                      setForm({ ...form, preco: e.target.value })
                    }
                  />
                </Field>
              </div>
              <Field label="Descrição">
                <textarea
                  className={`${inputCls} min-h-[90px] resize-y`}
                  value={form.descricao}
                  onChange={(e) =>
                    setForm({ ...form, descricao: e.target.value })
                  }
                  placeholder="Descrição do empreendimento…"
                />
              </Field>
              <Field label="Características (áreas comuns)">
                <div className="flex gap-2">
                  <input
                    className={inputCls}
                    value={featInput}
                    onChange={(e) => setFeatInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && featInput.trim()) {
                        e.preventDefault()
                        const v = featInput.trim()
                        setFeats((f) => (f.includes(v) ? f : [...f, v]))
                        setFeatInput('')
                      }
                    }}
                    placeholder="Digite e tecle Enter (ex.: Piscina)"
                  />
                </div>
                {feats.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {feats.map((f) => (
                      <span
                        key={f}
                        className="flex items-center gap-1 text-[13px] bg-[#eef4fb] text-[#1f6fc0] rounded-full pl-3 pr-1.5 py-1"
                      >
                        {f}
                        <button
                          type="button"
                          onClick={() =>
                            setFeats((arr) => arr.filter((x) => x !== f))
                          }
                          className="hover:bg-[#d9e6f5] rounded-full p-0.5"
                        >
                          <I.close className="w-3.5 h-3.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </Field>
              <Field label="Fotos">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="rounded-xl border-2 border-dashed border-[#cfe0f0] bg-[#f4f9fe] hover:bg-[#eaf4fd] transition-colors p-5 flex flex-col items-center gap-1"
                >
                  <I.upload className="w-6 h-6 text-[#298ee6]" />
                  <span className="text-[13px] font-medium text-[#4a4a4a]">
                    Enviar fotos
                  </span>
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  className="hidden"
                  onChange={(e) => addPhotos(e.target.files)}
                />
                {(existingFotos.length > 0 || photos.length > 0) && (
                  <div className="grid grid-cols-4 gap-2 mt-1">
                    {existingFotos.map((url) => (
                      <div
                        key={url}
                        className="relative rounded-lg overflow-hidden border border-[#ececec] aspect-square bg-[#f0f0f0] group"
                      >
                        <img
                          src={url}
                          alt="foto já salva"
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removerFotoExistente(url)}
                          aria-label="Remover foto"
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <I.close className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                    {photos.map((p) => (
                      <div
                        key={p.url}
                        className="rounded-lg overflow-hidden border border-[#ececec] aspect-square bg-[#f0f0f0]"
                      >
                        <img
                          src={p.url}
                          alt={p.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </Field>
            </div>
            <div className="flex-shrink-0 border-t border-[#f0f0f0] p-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setDrawer(false)
                  resetForm()
                }}
                className="rounded-xl px-4 py-2.5 text-[14px] font-semibold text-[#5a5a5a] hover:bg-[#f2f2f2] transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={salvar}
                disabled={saving}
                className="rounded-xl bg-[#298ee6] hover:bg-[#2180d0] text-white px-5 py-2.5 text-[14px] font-semibold transition-colors disabled:opacity-60"
              >
                {saving
                  ? 'Salvando…'
                  : editingSiteEmpId
                    ? 'Salvar alterações'
                    : 'Salvar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Drawer: editar empreendimento (REAL — salva na coleção conteudo) */}
      {editing && (
        <EditEmpDrawer
          emp={editing}
          onClose={() => setEditing(null)}
          onSave={salvarEdicao}
          onUploadVideo={(file, onProgress) =>
            painelUploadVideo(
              senha,
              file,
              slugifyName(editing.nome) || 'lancamentos',
              onProgress,
            )
          }
        />
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] bg-[#1a1a1a] text-white text-[14px] px-5 py-3 rounded-xl shadow-lg max-w-[90vw] text-center">
          {toast}
        </div>
      )}

      <style>
        {
          '@keyframes slideIn{from{transform:translateX(100%)}to{transform:translateX(0)}}'
        }
      </style>
    </div>
  )
}
