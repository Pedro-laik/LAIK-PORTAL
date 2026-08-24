'use client'

import Image from 'next/image'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  type FeaturedItem,
  type PainelBairro,
  painelBairros,
  painelDestaques,
  painelSaveDestaques,
  painelUpload,
} from './painelApi'
import { PainelIcons as I } from './painelIcons'
import {
  type CatalogItem,
  CatalogApiError,
  catalogCreate,
  catalogDelete,
  catalogList,
  catalogSetActive,
  catalogUpdate,
  uploadVideo,
} from './prontosCatalogApi'

type Section = 'overview' | 'imoveis' | 'fotos' | 'destaques' | 'bairros'

const SENHA_KEY = 'painel-senha'
const PER_PAGE = 20
/**
 * Largura mínima pra uma foto ficar nítida no slide de destaque. O carrossel
 * ocupa ~1440px no desktop; abaixo disso o navegador amplia e borra. As fotos do
 * catálogo da Kenlo variam de 530 a 1620px (é o que o corretor subiu — não há
 * versão maior a buscar), então o painel precisa avisar qual não serve.
 */
const LARGURA_MIN_SLIDE = 1200
const TYPES = ['Apartamento', 'Casa', 'Cobertura', 'Studio', 'Terreno', 'Comercial']

const BRL = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  maximumFractionDigits: 0,
})
const money = (n: number) => (n > 0 ? BRL.format(n) : '—')

const NAV: { key: Section; label: string; icon: (p: { className?: string }) => React.ReactNode }[] = [
  { key: 'overview', label: 'Visão geral', icon: I.grid },
  { key: 'imoveis', label: 'Imóveis', icon: I.building },
  { key: 'fotos', label: 'Fotos', icon: I.photo },
  { key: 'destaques', label: 'Destaques da home', icon: I.star },
  { key: 'bairros', label: 'Bairros', icon: I.pin },
]

function emptyForm(): Partial<CatalogItem> {
  return {
    titleSite: '',
    type: 'Apartamento',
    salePrice: 0,
    rentPrice: 0,
    condoPrice: 0,
    iptu: 0,
    areaUseful: 0,
    bedrooms: 0,
    suites: 0,
    bathrooms: 0,
    garages: 0,
    street: '',
    complement: '',
    neighborhood: '',
    city: 'São Paulo',
    state: 'SP',
    description: '',
    characteristics: [],
    brokerName: '',
    fotos: [],
    video: '',
    active: true,
  }
}

export function ProntosCatalogAdmin() {
  const [senha, setSenha] = useState('')
  const [authed, setAuthed] = useState(false)
  const [loginErr, setLoginErr] = useState('')
  const [loggingIn, setLoggingIn] = useState(false)
  const [section, setSection] = useState<Section>('imoveis')

  const [items, setItems] = useState<CatalogItem[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [query, setQuery] = useState('')
  const [purpose, setPurpose] = useState<'' | 'comprar' | 'alugar'>('')
  const [activeFilter, setActiveFilter] = useState<'' | 'true' | 'false'>('')
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState('')

  const [stats, setStats] = useState<{
    total: number
    ativos: number
    venda: number
    locacao: number
  } | null>(null)
  const [bairros, setBairros] = useState<PainelBairro[]>([])
  const [bairrosLoading, setBairrosLoading] = useState(false)
  const [avulsas, setAvulsas] = useState<string[]>([])
  const [uploadingAvulsa, setUploadingAvulsa] = useState(false)
  const [destaques, setDestaques] = useState<FeaturedItem[]>([])
  const [savingDestaques, setSavingDestaques] = useState(false)
  const [destaqueItems, setDestaqueItems] = useState<CatalogItem[]>([])
  const [destaqueQuery, setDestaqueQuery] = useState('')
  /** Largura real de cada foto, medida quando a miniatura carrega. */
  const [larguras, setLarguras] = useState<Record<string, number>>({})
  const [loadingDestaques, setLoadingDestaques] = useState(false)

  const [editing, setEditing] = useState<Partial<CatalogItem> | null>(null)
  const [isNew, setIsNew] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadingVideo, setUploadingVideo] = useState(false)
  const [videoPct, setVideoPct] = useState(0)
  const [charInput, setCharInput] = useState('')

  const showToast = useCallback((msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(''), 3000)
  }, [])

  const load = useCallback(
    async (s: string, p: number) => {
      setLoading(true)
      try {
        const res = await catalogList(s, {
          page: p,
          perPage: PER_PAGE,
          query: query.trim() || undefined,
          purpose: purpose || undefined,
          active: activeFilter === '' ? undefined : activeFilter === 'true',
        })
        setItems(res.items)
        setTotal(res.total)
        setTotalPages(res.totalPages)
        setPage(res.page)
      } catch (e) {
        showToast(e instanceof CatalogApiError ? e.message : 'Erro ao listar.')
        if (e instanceof CatalogApiError && e.status === 401) setAuthed(false)
      } finally {
        setLoading(false)
      }
    },
    [query, purpose, activeFilter, showToast],
  )

  const loadStats = useCallback(async (s: string) => {
    try {
      const [all, ativos, venda, locacao] = await Promise.all([
        catalogList(s, { page: 1, perPage: 1 }),
        catalogList(s, { page: 1, perPage: 1, active: true }),
        catalogList(s, { page: 1, perPage: 1, purpose: 'comprar' }),
        catalogList(s, { page: 1, perPage: 1, purpose: 'alugar' }),
      ])
      setStats({
        total: all.total,
        ativos: ativos.total,
        venda: venda.total,
        locacao: locacao.total,
      })
    } catch {
      /* silencioso — o card mostra — */
    }
  }, [])

  const loadBairros = useCallback(
    async (s: string) => {
      setBairrosLoading(true)
      try {
        setBairros(await painelBairros(s))
      } catch (e) {
        showToast(e instanceof Error ? e.message : 'Erro ao carregar bairros.')
      } finally {
        setBairrosLoading(false)
      }
    },
    [showToast],
  )

  const loadDestaques = useCallback(
    async (s: string) => {
      try {
        setDestaques(await painelDestaques(s))
      } catch (e) {
        showToast(e instanceof Error ? e.message : 'Erro ao carregar destaques.')
      }
    },
    [showToast],
  )

  const loadDestaqueItems = useCallback(
    async (s: string, q = destaqueQuery) => {
      setLoadingDestaques(true)
      try {
        const res = await catalogList(s, {
          page: 1,
          perPage: 60,
          query: q.trim() || undefined,
          active: true,
        })
        setDestaqueItems(res.items)
      } catch (e) {
        showToast(e instanceof CatalogApiError ? e.message : 'Erro ao listar imóveis.')
      } finally {
        setLoadingDestaques(false)
      }
    },
    [destaqueQuery, showToast],
  )

  const afterAuth = useCallback(
    (s: string) => {
      setAuthed(true)
      load(s, 1)
      loadStats(s)
      loadDestaques(s)
    },
    [load, loadDestaques, loadStats],
  )

  const didInit = useRef(false)
  useEffect(() => {
    if (didInit.current) return
    didInit.current = true
    const saved = sessionStorage.getItem(SENHA_KEY)
    if (!saved) return
    catalogList(saved, { page: 1, perPage: 1 })
      .then(() => {
        setSenha(saved)
        afterAuth(saved)
      })
      .catch(() => sessionStorage.removeItem(SENHA_KEY))
  }, [afterAuth])

  const doLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoginErr('')
    setLoggingIn(true)
    try {
      await catalogList(senha, { page: 1, perPage: 1 })
      sessionStorage.setItem(SENHA_KEY, senha)
      afterAuth(senha)
    } catch (err) {
      setLoginErr(err instanceof CatalogApiError ? err.message : 'Erro ao entrar.')
    } finally {
      setLoggingIn(false)
    }
  }

  const openNew = () => {
    setEditing(emptyForm())
    setIsNew(true)
    setCharInput('')
  }
  const openEdit = (it: CatalogItem) => {
    setEditing({ ...it })
    setIsNew(false)
    setCharInput('')
  }
  const closeDrawer = () => {
    setEditing(null)
    setCharInput('')
  }
  const setField = <K extends keyof CatalogItem>(k: K, v: CatalogItem[K]) =>
    setEditing((f) => (f ? { ...f, [k]: v } : f))

  const save = async () => {
    if (!editing) return
    setSaving(true)
    try {
      if (isNew) {
        await catalogCreate(senha, editing)
        showToast('Imóvel criado.')
      } else if (editing.reference) {
        await catalogUpdate(senha, editing.reference, editing)
        showToast('Alterações salvas.')
      }
      closeDrawer()
      await load(senha, page)
      loadStats(senha)
    } catch (e) {
      showToast(e instanceof CatalogApiError ? e.message : 'Erro ao salvar.')
    } finally {
      setSaving(false)
    }
  }

  const toggleActive = async (it: CatalogItem) => {
    try {
      await catalogSetActive(senha, it.reference, !it.active)
      setItems((prev) =>
        prev.map((x) => (x.reference === it.reference ? { ...x, active: !x.active } : x)),
      )
      loadStats(senha)
    } catch (e) {
      showToast(e instanceof CatalogApiError ? e.message : 'Erro ao alterar.')
    }
  }

  const remove = async (it: CatalogItem) => {
    if (!confirm(`Apagar "${it.titleSite || it.reference}"? Não dá pra desfazer.`)) return
    try {
      await catalogDelete(senha, it.reference)
      showToast('Imóvel apagado.')
      await load(senha, page)
      loadStats(senha)
    } catch (e) {
      showToast(e instanceof CatalogApiError ? e.message : 'Erro ao apagar.')
    }
  }

  const onUpload = async (files: FileList | null) => {
    if (!files?.length || !editing) return
    setUploading(true)
    try {
      const urls = await painelUpload(
        senha,
        Array.from(files),
        `prontos/${editing.reference || 'novos'}`,
      )
      setField('fotos', [...(editing.fotos || []), ...urls])
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Erro no upload.')
    } finally {
      setUploading(false)
    }
  }

  /** Vídeo sobe DIRETO pro R2 (não passa pelo servidor) — ver uploadVideo. */
  const onUploadVideo = async (file: File | null) => {
    if (!file || !editing) return
    setVideoPct(0)
    setUploadingVideo(true)
    try {
      const url = await uploadVideo(
        senha,
        file,
        `prontos/${editing.reference || 'novos'}`,
        setVideoPct,
      )
      setField('video', url)
      showToast('Vídeo enviado. Salve o imóvel pra publicar.')
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Erro no upload do vídeo.')
    } finally {
      setUploadingVideo(false)
    }
  }

  const onUploadAvulsa = async (files: FileList | null) => {
    if (!files?.length) return
    setUploadingAvulsa(true)
    try {
      const urls = await painelUpload(senha, Array.from(files), 'geral')
      setAvulsas((prev) => [...urls, ...prev])
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Erro no upload.')
    } finally {
      setUploadingAvulsa(false)
    }
  }

  const addChar = () => {
    const v = charInput.trim()
    if (!v || !editing) return
    setField('characteristics', [...(editing.characteristics || []), v])
    setCharInput('')
  }

  const toggleDestaque = (reference: string) => {
    setDestaques((prev) =>
      prev.some((d) => d.slug === reference)
        ? prev.filter((d) => d.slug !== reference)
        : [...prev, { slug: reference, caption: '' }],
    )
  }

  const setDestaqueCaption = (reference: string, caption: string) => {
    setDestaques((prev) =>
      prev.map((d) => (d.slug === reference ? { ...d, caption } : d)),
    )
  }

  /** Escolhe a foto do slide. `image` vazio remove a escolha (volta pra capa). */
  const setDestaqueImage = (reference: string, image: string) => {
    setDestaques((prev) =>
      prev.map((d) =>
        d.slug === reference ? { ...d, image: image || undefined } : d,
      ),
    )
  }

  const salvarDestaques = async () => {
    setSavingDestaques(true)
    try {
      await painelSaveDestaques(senha, destaques)
      showToast('Destaques salvos — já valem na home.')
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Erro ao salvar destaques.')
    } finally {
      setSavingDestaques(false)
    }
  }

  const goSection = (s: Section) => {
    setSection(s)
    if (authed && s === 'bairros' && bairros.length === 0) loadBairros(senha)
    if (authed && s === 'destaques' && destaqueItems.length === 0) {
      loadDestaqueItems(senha)
    }
  }

  return (
    <div className="min-h-screen bg-[#f6f7f9] font-manrope text-[#1a1a1a] flex">
      {/* Sidebar */}
      <aside className="hidden md:flex w-[248px] flex-shrink-0 flex-col border-r border-[#e8e8e8] bg-white">
        <div className="h-[68px] flex items-center px-6 border-b border-[#f0f0f0]">
          <Image
            src="/abyara-30-navy.png"
            alt="Abyara"
            width={120}
            height={30}
            className="h-7 w-auto object-contain"
          />
        </div>
        <nav className="flex-1 p-3 flex flex-col gap-1">
          {NAV.map((n) => {
            const active = section === n.key
            return (
              <button
                key={n.key}
                type="button"
                onClick={() => goSection(n.key)}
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
              A
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-semibold truncate">Admin Abyara</p>
              <p className="text-[11px] text-[#9a9a9a] truncate">admin@abyara.com.br</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-[68px] flex items-center justify-between px-5 sm:px-8 border-b border-[#e8e8e8] bg-white">
          <div className="flex items-center gap-3">
            <h1 className="text-[18px] font-bold">
              {NAV.find((n) => n.key === section)?.label}
            </h1>
            {authed ? (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#dcf5e7] text-[#1f9d57] border border-[#bfe9d2]">
                conectado ao banco{stats ? ` · ${stats.total} imóveis` : ''}
              </span>
            ) : (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#fff3cd] text-[#8a6d1a] border border-[#f2e4b0]">
                modo demonstração
              </span>
            )}
          </div>
          {authed && section === 'imoveis' && (
            <button
              type="button"
              onClick={openNew}
              className="hidden sm:flex items-center gap-2 rounded-xl bg-[#298ee6] hover:bg-[#2180d0] text-white px-4 py-2.5 text-[14px] font-semibold transition-colors"
            >
              <I.plus className="w-[18px] h-[18px]" />
              Adicionar imóvel
            </button>
          )}
        </header>

        <main className="flex-1 p-5 sm:p-8 overflow-y-auto">
          {!authed ? (
            <form
              onSubmit={doLogin}
              className="bg-white rounded-2xl border border-[#ececec] p-6 w-full max-w-md"
            >
              <h2 className="font-bold text-lg mb-1">Entrar no painel</h2>
              <p className="text-[14px] text-[#808080] mb-4">
                Digite a senha para gerenciar o catálogo de imóveis prontos (salva
                direto no banco do site).
              </p>
              <input
                type="password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder="Senha do painel"
                className={inputCls}
              />
              {loginErr && <p className="text-sm text-red-600 mt-2">{loginErr}</p>}
              <button
                type="submit"
                disabled={loggingIn || !senha}
                className="w-full mt-3 rounded-xl bg-[#298ee6] text-white font-semibold py-3 hover:bg-[#2180d0] transition-colors disabled:opacity-50"
              >
                {loggingIn ? 'Entrando…' : 'Entrar'}
              </button>
            </form>
          ) : section === 'overview' ? (
            <OverviewSection stats={stats} bairros={bairros} />
          ) : section === 'imoveis' ? (
            <ImoveisSection
              items={items}
              loading={loading}
              query={query}
              setQuery={setQuery}
              purpose={purpose}
              setPurpose={setPurpose}
              activeFilter={activeFilter}
              setActiveFilter={setActiveFilter}
              onFilter={() => load(senha, 1)}
              page={page}
              totalPages={totalPages}
              onPage={(p) => load(senha, p)}
              onEdit={openEdit}
              onToggle={toggleActive}
              onRemove={remove}
            />
          ) : section === 'fotos' ? (
            <FotosSection
              avulsas={avulsas}
              uploading={uploadingAvulsa}
              onUpload={onUploadAvulsa}
              onCopy={(u) => {
                navigator.clipboard?.writeText(u)
                showToast('Link copiado.')
              }}
            />
          ) : section === 'bairros' ? (
            <BairrosSection
              bairros={bairros}
              loading={bairrosLoading}
              onReload={() => loadBairros(senha)}
            />
          ) : (
            <DestaquesSection
              destaques={destaques}
              items={destaqueItems}
              query={destaqueQuery}
              setQuery={setDestaqueQuery}
              loading={loadingDestaques}
              saving={savingDestaques}
              onSearch={() => loadDestaqueItems(senha)}
              onToggle={toggleDestaque}
              onCaption={setDestaqueCaption}
              onImage={setDestaqueImage}
              larguras={larguras}
              onMedida={(url, largura) =>
                setLarguras((prev) =>
                  prev[url] === largura ? prev : { ...prev, [url]: largura },
                )
              }
              onSave={salvarDestaques}
            />
          )}
        </main>
      </div>

      {editing && (
        <EditDrawer
          editing={editing}
          isNew={isNew}
          saving={saving}
          uploading={uploading}
          uploadingVideo={uploadingVideo}
          videoPct={videoPct}
          onUploadVideo={onUploadVideo}
          charInput={charInput}
          setCharInput={setCharInput}
          addChar={addChar}
          setField={setField}
          onUpload={onUpload}
          onClose={closeDrawer}
          onSave={save}
        />
      )}

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[#1a1a1a] text-white text-sm px-4 py-2.5 rounded-xl shadow-lg">
          {toast}
        </div>
      )}
    </div>
  )
}

/* ─────────── Seções ─────────── */

function OverviewSection({
  stats,
  bairros,
}: {
  stats: { total: number; ativos: number; venda: number; locacao: number } | null
  bairros: PainelBairro[]
}) {
  const cards = [
    { label: 'Imóveis no catálogo', value: stats?.total ?? '—' },
    { label: 'Ativos no site', value: stats?.ativos ?? '—' },
    { label: 'À venda', value: stats?.venda ?? '—' },
    { label: 'Para locação', value: stats?.locacao ?? '—' },
  ]
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((c) => (
        <div key={c.label} className="rounded-2xl bg-white border border-[#ececec] p-5">
          <p className="text-[13px] text-[#808080]">{c.label}</p>
          <p className="text-[28px] font-bold mt-1">{c.value}</p>
        </div>
      ))}
      <div className="rounded-2xl bg-white border border-[#ececec] p-5 col-span-2">
        <p className="text-[13px] text-[#808080]">Bairros com imóveis</p>
        <p className="text-[28px] font-bold mt-1">{bairros.length || '—'}</p>
      </div>
    </div>
  )
}

function ImoveisSection(props: {
  items: CatalogItem[]
  loading: boolean
  query: string
  setQuery: (v: string) => void
  purpose: '' | 'comprar' | 'alugar'
  setPurpose: (v: '' | 'comprar' | 'alugar') => void
  activeFilter: '' | 'true' | 'false'
  setActiveFilter: (v: '' | 'true' | 'false') => void
  onFilter: () => void
  page: number
  totalPages: number
  onPage: (p: number) => void
  onEdit: (it: CatalogItem) => void
  onToggle: (it: CatalogItem) => void
  onRemove: (it: CatalogItem) => void
}) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-3 items-center">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            props.onFilter()
          }}
          className="flex-1 min-w-[240px]"
        >
          <input
            value={props.query}
            onChange={(e) => props.setQuery(e.target.value)}
            placeholder="Buscar por título, bairro ou referência…"
            className={inputCls}
          />
        </form>
        <select
          value={props.purpose}
          onChange={(e) => props.setPurpose(e.target.value as '' | 'comprar' | 'alugar')}
          className={selectCls}
        >
          <option value="">Venda e locação</option>
          <option value="comprar">Só venda</option>
          <option value="alugar">Só locação</option>
        </select>
        <select
          value={props.activeFilter}
          onChange={(e) => props.setActiveFilter(e.target.value as '' | 'true' | 'false')}
          className={selectCls}
        >
          <option value="">Ativos e inativos</option>
          <option value="true">Só ativos</option>
          <option value="false">Só inativos</option>
        </select>
        <button
          type="button"
          onClick={props.onFilter}
          className="rounded-xl border border-[#d8d8d8] px-4 py-2.5 text-sm font-medium bg-white hover:border-[#298ee6]"
        >
          Filtrar
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-[#ececec] overflow-hidden">
        {props.loading ? (
          <div className="py-16 text-center text-[#808080] text-sm">Carregando…</div>
        ) : props.items.length === 0 ? (
          <div className="py-16 text-center text-[#808080] text-sm">
            Nenhum imóvel encontrado.
          </div>
        ) : (
          <ul className="divide-y divide-[#f0f0f0]">
            {props.items.map((it) => (
              <li key={it.reference} className="flex items-center gap-4 px-4 py-3 hover:bg-[#fafbfc]">
                <div className="w-16 h-16 rounded-lg bg-[#f2f2f2] overflow-hidden flex-shrink-0">
                  {it.fotos[0] && (
                    // biome-ignore lint/a11y/useAltText: thumbnail
                    <img src={it.fotos[0]} className="w-full h-full object-cover" alt="" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate">
                    {it.titleSite || `${it.type} em ${it.neighborhood}`}
                    {!it.active && (
                      <span className="ml-2 text-xs font-medium text-orange-600">(inativo)</span>
                    )}
                    {it.source === 'painel' && (
                      <span className="ml-2 text-xs font-medium text-[#298ee6]">criado no painel</span>
                    )}
                  </p>
                  <p className="text-xs text-[#808080] truncate">
                    {[it.neighborhood, it.city].filter(Boolean).join(', ')} · {it.reference}
                  </p>
                  <p className="text-xs text-[#595959] mt-0.5">
                    {it.salePrice > 0 && <>Venda {money(it.salePrice)} </>}
                    {it.rentPrice > 0 && <>· Locação {money(it.rentPrice)}</>}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => props.onToggle(it)}
                  className={`text-xs font-medium px-3 py-1.5 rounded-lg border ${it.active ? 'border-[#d8d8d8] text-[#595959] hover:border-orange-400' : 'border-green-300 text-green-700 hover:bg-green-50'}`}
                >
                  {it.active ? 'Desativar' : 'Ativar'}
                </button>
                <button
                  type="button"
                  onClick={() => props.onEdit(it)}
                  className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#298ee6] text-white hover:bg-[#2180d0]"
                >
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => props.onRemove(it)}
                  className="text-xs font-medium px-3 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                >
                  Excluir
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {props.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={props.page <= 1}
            onClick={() => props.onPage(props.page - 1)}
            className="px-3 py-1.5 rounded-lg border border-[#d8d8d8] text-sm bg-white disabled:opacity-40"
          >
            ← Anterior
          </button>
          <span className="text-sm text-[#808080]">
            Página {props.page} de {props.totalPages}
          </span>
          <button
            type="button"
            disabled={props.page >= props.totalPages}
            onClick={() => props.onPage(props.page + 1)}
            className="px-3 py-1.5 rounded-lg border border-[#d8d8d8] text-sm bg-white disabled:opacity-40"
          >
            Próxima →
          </button>
        </div>
      )}
    </div>
  )
}

function FotosSection({
  avulsas,
  uploading,
  onUpload,
  onCopy,
}: {
  avulsas: string[]
  uploading: boolean
  onUpload: (files: FileList | null) => void
  onCopy: (url: string) => void
}) {
  return (
    <div className="flex flex-col gap-4 max-w-3xl">
      <div className="rounded-2xl bg-white border border-[#ececec] p-6">
        <h2 className="font-bold text-base mb-1">Enviar fotos avulsas</h2>
        <p className="text-[13px] text-[#808080] mb-4">
          Sobe pro R2 e devolve o link público (pra usar onde precisar). Fotos de
          um imóvel específico você anexa na edição do imóvel.
        </p>
        <label className="inline-block cursor-pointer text-sm rounded-xl border border-dashed border-[#d8d8d8] px-4 py-2.5 hover:border-[#298ee6]">
          {uploading ? 'Enviando…' : '+ Enviar fotos'}
          <input
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            disabled={uploading}
            onChange={(e) => onUpload(e.target.files)}
          />
        </label>
      </div>
      {avulsas.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
          {avulsas.map((u) => (
            <button
              key={u}
              type="button"
              onClick={() => onCopy(u)}
              title="Copiar link"
              className="relative aspect-square rounded-xl overflow-hidden border border-[#e8e8e8]"
            >
              {/* biome-ignore lint/a11y/useAltText: thumbnail */}
              <img src={u} className="w-full h-full object-cover" alt="" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function BairrosSection({
  bairros,
  loading,
  onReload,
}: {
  bairros: PainelBairro[]
  loading: boolean
  onReload: () => void
}) {
  return (
    <div className="flex flex-col gap-4 max-w-3xl">
      <div className="flex items-center justify-between">
        <p className="text-[14px] text-[#5a5a5a]">
          Bairros com imóveis no catálogo (agregado real).
        </p>
        <button
          type="button"
          onClick={onReload}
          className="text-sm rounded-xl border border-[#d8d8d8] px-3 py-2 bg-white hover:border-[#298ee6]"
        >
          {loading ? 'Carregando…' : 'Recarregar'}
        </button>
      </div>
      <div className="bg-white rounded-2xl border border-[#ececec] overflow-hidden">
        {bairros.length === 0 ? (
          <div className="py-12 text-center text-[#808080] text-sm">
            {loading ? 'Carregando…' : 'Clique em Recarregar para listar.'}
          </div>
        ) : (
          <ul className="divide-y divide-[#f0f0f0]">
            {bairros.map((b) => (
              <li key={b.nome} className="flex items-center justify-between px-4 py-3">
                <span className="text-sm font-medium">{b.nome}</span>
                <span className="text-xs text-[#808080]">
                  {b.emps} imóveis{b.google ? ' · Google ✓' : ''}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

function DestaquesSection({
  destaques,
  items,
  query,
  setQuery,
  loading,
  saving,
  onSearch,
  onToggle,
  onCaption,
  onImage,
  larguras,
  onMedida,
  onSave,
}: {
  destaques: FeaturedItem[]
  items: CatalogItem[]
  query: string
  setQuery: (v: string) => void
  loading: boolean
  saving: boolean
  onSearch: () => void
  onToggle: (reference: string) => void
  onCaption: (reference: string, caption: string) => void
  /** URL da foto escolhida; string vazia volta pra capa padrão. */
  onImage: (reference: string, image: string) => void
  /** Largura real medida por URL (pra avisar quando a foto vai borrar no slide). */
  larguras: Record<string, number>
  onMedida: (url: string, largura: number) => void
  onSave: () => void
}) {
  return (
    <div className="flex flex-col gap-4 max-w-4xl">
      <div className="rounded-2xl bg-white border border-[#ececec] p-5 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-[15px] font-semibold text-[#1a1a1a]">
              Destaques da home
            </p>
            <p className="text-[13px] text-[#8a8a8a] mt-0.5">
              {destaques.length} imóvel(is) selecionado(s). Salve para publicar no
              carrossel da home.
            </p>
          </div>
          <button
            type="button"
            onClick={onSave}
            disabled={saving}
            className="rounded-xl bg-[#298ee6] hover:bg-[#2180d0] text-white px-4 py-2.5 text-[14px] font-semibold transition-colors disabled:opacity-60 flex-shrink-0"
          >
            {saving ? 'Salvando...' : 'Salvar destaques'}
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            onSearch()
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por título, bairro ou referência..."
            className={inputCls}
          />
          <button
            type="submit"
            className="rounded-xl border border-[#d8d8d8] px-4 py-2.5 text-sm font-medium bg-white hover:border-[#298ee6] whitespace-nowrap"
          >
            {loading ? 'Buscando...' : 'Buscar'}
          </button>
        </form>
      </div>

      <div className="rounded-2xl bg-white border border-[#ececec] overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-[#808080] text-sm">
            Carregando...
          </div>
        ) : items.length === 0 ? (
          <div className="py-16 text-center text-[#808080] text-sm">
            Nenhum imóvel ativo encontrado. Busque pelo código, título ou bairro.
          </div>
        ) : (
          <ul className="divide-y divide-[#f0f0f0]">
            {items.map((it) => {
              const selected = destaques.find((d) => d.slug === it.reference)
              const on = !!selected
              return (
                <li key={it.reference} className="px-4 py-3.5">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-lg bg-[#f2f2f2] overflow-hidden flex-shrink-0">
                      {it.fotos[0] && (
                        // biome-ignore lint/a11y/useAltText: thumbnail
                        <img src={it.fotos[0]} className="w-full h-full object-cover" alt="" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate">
                        {it.titleSite || `${it.type} em ${it.neighborhood}`}
                      </p>
                      <p className="text-xs text-[#808080] truncate">
                        {[it.neighborhood, it.city].filter(Boolean).join(', ')} · {it.reference}
                      </p>
                      <p className="text-xs text-[#595959] mt-0.5">
                        {it.salePrice > 0 && <>Venda {money(it.salePrice)} </>}
                        {it.rentPrice > 0 && <>· Locação {money(it.rentPrice)}</>}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggle(it.reference)}
                      className={`relative w-11 h-6 rounded-full transition-colors flex-shrink-0 ${on ? 'bg-[#298ee6]' : 'bg-[#d8d8d8]'}`}
                      aria-label="Alternar destaque"
                    >
                      <span
                        className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all ${on ? 'left-[22px]' : 'left-0.5'}`}
                      />
                    </button>
                  </div>
                  {on && (
                    <div className="mt-3 flex flex-col gap-3">
                      <input
                        value={selected.caption}
                        onChange={(e) => onCaption(it.reference, e.target.value)}
                        maxLength={120}
                        placeholder="Legenda opcional que aparece no slide"
                        className={inputCls}
                      />

                      {/* Escolha de qual foto do imóvel vai no slide. Sem escolha,
                          o carrossel usa a capa (1ª foto). */}
                      {it.fotos.length > 0 && (
                        <div>
                          <p className="text-xs font-medium text-[#595959] mb-1.5">
                            Foto do slide{' '}
                            <span className="text-[#8a8a8a] font-normal">
                              — clique pra escolher; sem escolha usa a capa. A
                              etiqueta laranja marca foto pequena (abaixo de{' '}
                              {LARGURA_MIN_SLIDE}px), que fica borrada no slide.
                            </span>
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {it.fotos.map((url, i) => {
                              const isChosen = selected.image
                                ? selected.image === url
                                : i === 0
                              return (
                                <button
                                  key={url}
                                  type="button"
                                  onClick={() =>
                                    onImage(it.reference, isChosen && selected.image ? '' : url)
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
                                  {/* biome-ignore lint/a11y/useAltText: thumbnail */}
                                  <img
                                    src={url}
                                    className="w-full h-full object-cover"
                                    alt=""
                                    // Mede a resolução REAL ao carregar. Foto de
                                    // catálogo da Kenlo vai de 530px a 1620px, e o
                                    // slide exibe a ~1440 — abaixo disso amplia e
                                    // borra. Sem esse aviso o admin escolhe no
                                    // escuro (reclamação de 07/08/2026).
                                    onLoad={(e) => {
                                      const el = e.currentTarget
                                      onMedida(url, el.naturalWidth)
                                    }}
                                  />
                                  {isChosen && (
                                    <span className="absolute bottom-0 inset-x-0 bg-[#298ee6] text-white text-[10px] py-0.5 text-center font-medium">
                                      {selected.image ? 'escolhida' : 'capa'}
                                    </span>
                                  )}
                                  {larguras[url] !== undefined &&
                                    larguras[url] < LARGURA_MIN_SLIDE && (
                                      <span
                                        className="absolute top-0.5 right-0.5 rounded bg-orange-500 px-1 text-[9px] font-bold text-white"
                                        title={`${larguras[url]}px de largura — o slide usa ~1440px, então esta foto vai borrar`}
                                      >
                                        {larguras[url]}px
                                      </span>
                                    )}
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}

function DestaquesPlaceholder() {
  return (
    <div className="rounded-2xl bg-white border border-[#ececec] p-6 max-w-md text-[14px] text-[#5a5a5a]">
      Destaques da home do Prontos ainda não está ligado (precisa do carrossel da
      home apontar pro catálogo Prontos). Enquanto isso, use a lista de{' '}
      <strong>Imóveis</strong> pra gerenciar o acervo. Em breve.
    </div>
  )
}

/* ─────────── Drawer de edição ─────────── */

const inputCls =
  'w-full rounded-xl border border-[#d8d8d8] px-3 py-2.5 text-sm text-[#1a1a1a] outline-none focus:border-[#298ee6] bg-white'
const selectCls =
  'rounded-xl border border-[#d8d8d8] px-3 py-2.5 text-sm bg-white outline-none'

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-[#595959] mb-1 block">{label}</span>
      {children}
    </label>
  )
}

function NumField({
  label,
  value,
  onChange,
}: {
  label: string
  value: number
  onChange: (v: number) => void
}) {
  return (
    <Field label={label}>
      <input
        type="number"
        min={0}
        value={value || ''}
        onChange={(e) => onChange(Number(e.target.value) || 0)}
        className={inputCls}
      />
    </Field>
  )
}

function EditDrawer(props: {
  editing: Partial<CatalogItem>
  isNew: boolean
  saving: boolean
  uploading: boolean
  uploadingVideo: boolean
  /** Progresso 0..100 do upload de vídeo. */
  videoPct: number
  onUploadVideo: (file: File | null) => void
  charInput: string
  setCharInput: (v: string) => void
  addChar: () => void
  setField: <K extends keyof CatalogItem>(k: K, v: CatalogItem[K]) => void
  onUpload: (files: FileList | null) => void
  onClose: () => void
  onSave: () => void
}) {
  const { editing, setField } = props
  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <button type="button" aria-label="Fechar" className="flex-1 bg-black/40" onClick={props.onClose} />
      <div className="w-full max-w-xl bg-white h-full overflow-y-auto shadow-2xl">
        <div className="sticky top-0 bg-white border-b border-[#e8e8e8] px-6 py-4 flex items-center justify-between">
          <h2 className="font-bold text-lg">{props.isNew ? 'Adicionar imóvel' : 'Editar imóvel'}</h2>
          <button type="button" onClick={props.onClose} className="text-2xl leading-none text-[#808080] hover:text-[#1a1a1a]">
            ×
          </button>
        </div>
        <div className="px-6 py-5 flex flex-col gap-4">
          <Field label="Título do site (opcional — vazio compõe automático)">
            <input value={editing.titleSite || ''} onChange={(e) => setField('titleSite', e.target.value)} className={inputCls} placeholder="Ex.: Apartamento reformado em Moema" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Tipo">
              <select value={editing.type || ''} onChange={(e) => setField('type', e.target.value)} className={inputCls}>
                {TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </Field>
            <Field label="Corretor responsável">
              <input value={editing.brokerName || ''} onChange={(e) => setField('brokerName', e.target.value)} className={inputCls} />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <NumField label="Preço de venda (R$)" value={editing.salePrice || 0} onChange={(v) => setField('salePrice', v)} />
            <NumField label="Preço de locação (R$)" value={editing.rentPrice || 0} onChange={(v) => setField('rentPrice', v)} />
            <NumField label="Condomínio (R$)" value={editing.condoPrice || 0} onChange={(v) => setField('condoPrice', v)} />
            <NumField label="IPTU (R$)" value={editing.iptu || 0} onChange={(v) => setField('iptu', v)} />
          </div>
          <div className="grid grid-cols-4 gap-3">
            <NumField label="Área (m²)" value={editing.areaUseful || 0} onChange={(v) => setField('areaUseful', v)} />
            <NumField label="Quartos" value={editing.bedrooms || 0} onChange={(v) => setField('bedrooms', v)} />
            <NumField label="Suítes" value={editing.suites || 0} onChange={(v) => setField('suites', v)} />
            <NumField label="Banheiros" value={editing.bathrooms || 0} onChange={(v) => setField('bathrooms', v)} />
          </div>
          <div className="grid grid-cols-4 gap-3">
            <NumField label="Vagas" value={editing.garages || 0} onChange={(v) => setField('garages', v)} />
          </div>
          <Field label="Endereço">
            <input value={editing.street || ''} onChange={(e) => setField('street', e.target.value)} className={inputCls} placeholder="Rua, número" />
          </Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Bairro">
              <input value={editing.neighborhood || ''} onChange={(e) => setField('neighborhood', e.target.value)} className={inputCls} />
            </Field>
            <Field label="Cidade">
              <input value={editing.city || ''} onChange={(e) => setField('city', e.target.value)} className={inputCls} />
            </Field>
            <Field label="UF">
              <input value={editing.state || ''} onChange={(e) => setField('state', e.target.value)} className={inputCls} maxLength={2} />
            </Field>
          </div>
          <Field label="Descrição">
            <textarea value={editing.description || ''} onChange={(e) => setField('description', e.target.value)} rows={5} className={`${inputCls} resize-y`} />
          </Field>
          <Field label="Características">
            <div className="flex gap-2">
              <input
                value={props.charInput}
                onChange={(e) => props.setCharInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    props.addChar()
                  }
                }}
                className={inputCls}
                placeholder="Ex.: Piscina, Academia… (Enter pra adicionar)"
              />
              <button type="button" onClick={props.addChar} className="px-3 rounded-xl border border-[#d8d8d8] text-sm">+</button>
            </div>
            {(editing.characteristics || []).length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {(editing.characteristics || []).map((c, i) => (
                  <span key={`${c}-${i}`} className="flex items-center gap-1 text-xs bg-[#f2f2f2] rounded-full px-3 py-1">
                    {c}
                    <button
                      type="button"
                      onClick={() => setField('characteristics', (editing.characteristics || []).filter((_, j) => j !== i))}
                      className="text-[#808080] hover:text-red-600"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </Field>
          <Field label="Fotos (a 1ª é a capa)">
            <div className="flex flex-wrap gap-2 mb-2">
              {(editing.fotos || []).map((url, i) => (
                <div key={url} className="relative w-24 h-24 rounded-lg overflow-hidden border border-[#e8e8e8] group">
                  {/* biome-ignore lint/a11y/useAltText: thumbnail */}
                  <img src={url} className="w-full h-full object-cover" alt="" />
                  {i === 0 && (
                    <span className="absolute top-1 left-1 text-[10px] bg-[#298ee6] text-white px-1.5 rounded">capa</span>
                  )}
                  <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity">
                    {i !== 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          const arr = [...(editing.fotos || [])]
                          const [x] = arr.splice(i, 1)
                          arr.unshift(x)
                          setField('fotos', arr)
                        }}
                        className="text-white text-[10px] px-1"
                      >
                        ★ capa
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setField('fotos', (editing.fotos || []).filter((_, j) => j !== i))}
                      className="text-white text-[10px] px-1 ml-auto"
                    >
                      × remover
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <label className="inline-block cursor-pointer text-sm rounded-xl border border-dashed border-[#d8d8d8] px-4 py-2 hover:border-[#298ee6]">
              {props.uploading ? 'Enviando…' : '+ Enviar fotos'}
              <input type="file" accept="image/*" multiple className="hidden" disabled={props.uploading} onChange={(e) => props.onUpload(e.target.files)} />
            </label>
          </Field>

          {/* Vídeo — sobe DIRETO pro R2 (não passa pelo servidor), por isso
              aceita arquivo grande. Máx 200MB; MP4, WebM ou MOV. */}
          <Field label="Vídeo do imóvel (opcional)">
            {editing.video ? (
              <div className="flex flex-col gap-2">
                {/* biome-ignore lint/a11y/useMediaCaption: vídeo do anúncio, sem faixa de legenda */}
                <video
                  src={editing.video}
                  controls
                  preload="metadata"
                  className="w-full max-h-56 rounded-xl bg-black"
                />
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setField('video', '')}
                    className="text-xs font-medium px-3 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                  >
                    Remover vídeo
                  </button>
                  <span className="text-[11px] text-[#8a8a8a] truncate">
                    Salve o imóvel pra publicar a mudança.
                  </span>
                </div>
              </div>
            ) : props.uploadingVideo ? (
              <div className="flex flex-col gap-1.5">
                <div className="h-2 rounded-full bg-[#f0f0f0] overflow-hidden">
                  <div
                    className="h-full bg-[#298ee6] transition-all"
                    style={{ width: `${props.videoPct}%` }}
                  />
                </div>
                <span className="text-xs text-[#595959]">
                  Enviando vídeo… {props.videoPct}%
                  {props.videoPct === 100 && ' (finalizando)'}
                </span>
              </div>
            ) : (
              <div className="flex flex-col gap-1">
                <label className="inline-block w-fit cursor-pointer text-sm rounded-xl border border-dashed border-[#d8d8d8] px-4 py-2 hover:border-[#298ee6]">
                  + Enviar vídeo
                  <input
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime"
                    className="hidden"
                    onChange={(e) => props.onUploadVideo(e.target.files?.[0] ?? null)}
                  />
                </label>
                <span className="text-[11px] text-[#8a8a8a]">
                  MP4, WebM ou MOV — até 100MB (≈4 a 7 min em 1080p). Vídeo
                  direto do celular costuma passar do limite: exporte em 1080p
                  antes de subir. Quanto menor o arquivo, mais rápido ele abre
                  no celular do cliente.
                </span>
              </div>
            )}
          </Field>

          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={editing.active !== false} onChange={(e) => setField('active', e.target.checked)} />
            Ativo (aparece no site)
          </label>
        </div>
        <div className="sticky bottom-0 bg-white border-t border-[#e8e8e8] px-6 py-4 flex gap-3">
          <button type="button" onClick={props.onSave} disabled={props.saving} className="flex-1 rounded-xl bg-[#298ee6] text-white font-semibold py-3 hover:bg-[#2180d0] disabled:opacity-50">
            {props.saving ? 'Salvando…' : props.isNew ? 'Criar imóvel' : 'Salvar alterações'}
          </button>
          <button type="button" onClick={props.onClose} className="rounded-xl border border-[#d8d8d8] px-5 py-3 text-sm font-medium">
            Cancelar
          </button>
        </div>
      </div>
    </div>
  )
}
