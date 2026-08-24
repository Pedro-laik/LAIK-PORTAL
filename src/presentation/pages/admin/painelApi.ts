/**
 * Cliente do BFF do painel (`/api/painel/empreendimentos`). A senha digitada no
 * login do painel vira o Bearer — validada no server contra PAINEL_SENHA.
 */
export interface PainelEmp {
  nome: string
  descricao: string
  caracteristicas: string[]
  caracteristicasImovel: string[]
  destaquePreco: string
  destaqueTexto: string
  /** Foto de capa do card, escolhida no painel. Vazio = escolha automática. */
  capaUrl?: string
  /** Vídeo do empreendimento (URL no R2). Vazio = sem vídeo. */
  video?: string
}

const BASE = '/api/painel/empreendimentos'

export class PainelError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
  }
}

async function parseError(res: Response): Promise<never> {
  const data = (await res.json().catch(() => ({}))) as { error?: string }
  const msg =
    res.status === 401
      ? 'Senha incorreta.'
      : res.status === 503
        ? 'Painel não configurado neste ambiente (falta PAINEL_SENHA).'
        : data.error || 'Erro ao falar com o servidor.'
  throw new PainelError(msg, res.status)
}

export async function painelList(senha: string): Promise<PainelEmp[]> {
  const res = await fetch(BASE, {
    headers: { Authorization: `Bearer ${senha}` },
  })
  if (!res.ok) return parseError(res)
  const data = (await res.json()) as { items: PainelEmp[] }
  return data.items
}

export async function painelSave(
  senha: string,
  emp: PainelEmp,
): Promise<void> {
  const res = await fetch(BASE, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${senha}`,
    },
    body: JSON.stringify(emp),
  })
  if (!res.ok) return parseError(res)
}

export interface PainelBairro {
  nome: string
  emps: number
  google: boolean
}

/** Bairros REAIS (agregados do catálogo) + selo Google. Server-side em /api/painel/bairros. */
export async function painelBairros(senha: string): Promise<PainelBairro[]> {
  const res = await fetch('/api/painel/bairros', {
    headers: { Authorization: `Bearer ${senha}` },
  })
  if (!res.ok) return parseError(res)
  const data = (await res.json()) as { items: PainelBairro[] }
  return data.items
}

export interface FeaturedItem {
  slug: string
  caption: string
  /** URL da foto escolhida pra este slide. Vazio => o carrossel usa a capa. */
  image?: string
}

/**
 * Fotos reais de um empreendimento, pra escolher a do slide sem sair da aba
 * Destaques (pedido do Ygor 06/08). Vem na ordem do site, capa primeiro.
 * Sem foto no acervo devolve lista vazia — a grade some, não vira erro.
 */
export async function painelFotos(
  senha: string,
  nome: string,
): Promise<string[]> {
  const res = await fetch(`/api/painel/fotos?nome=${encodeURIComponent(nome)}`, {
    headers: { Authorization: `Bearer ${senha}` },
  })
  if (!res.ok) return []
  const data = (await res.json()) as { fotos?: string[] }
  return Array.isArray(data.fotos) ? data.fotos : []
}

/** Destaques da home (carrossel). Lê o que está salvo no banco. */
export async function painelDestaques(senha: string): Promise<FeaturedItem[]> {
  const res = await fetch('/api/painel/destaques', {
    headers: { Authorization: `Bearer ${senha}` },
  })
  if (!res.ok) return parseError(res)
  const data = (await res.json()) as { items: FeaturedItem[] }
  return data.items
}

/** Salva os destaques da home (ordem + legendas). Vale no site após o TTL curto. */
export async function painelSaveDestaques(
  senha: string,
  items: FeaturedItem[],
): Promise<void> {
  const res = await fetch('/api/painel/destaques', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${senha}`,
    },
    body: JSON.stringify({ items }),
  })
  if (!res.ok) return parseError(res)
}

export interface PainelBanner {
  imagem: string
  imagemMobile?: string
  link: string
  alt: string
  ativo: boolean
}

/** Banner da home (null = não há banner cadastrado). */
export async function painelBanner(senha: string): Promise<PainelBanner | null> {
  const res = await fetch('/api/painel/banner', {
    headers: { Authorization: `Bearer ${senha}` },
  })
  if (!res.ok) return parseError(res)
  const data = (await res.json()) as { banner: PainelBanner | null }
  return data.banner
}

/** Salva o banner da home. `banner: null` tira do ar. */
export async function painelSaveBanner(
  senha: string,
  banner: PainelBanner | null,
): Promise<void> {
  const res = await fetch('/api/painel/banner', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${senha}`,
    },
    body: JSON.stringify({ banner }),
  })
  if (!res.ok) return parseError(res)
}

export interface PainelDepoimento {
  nome: string
  texto: string
  contexto?: string
  foto?: string
}

/** Depoimentos da home (lista vazia = seção não aparece no site). */
export async function painelDepoimentos(
  senha: string,
): Promise<PainelDepoimento[]> {
  const res = await fetch('/api/painel/depoimentos', {
    headers: { Authorization: `Bearer ${senha}` },
  })
  if (!res.ok) return parseError(res)
  const data = (await res.json()) as { items: PainelDepoimento[] }
  return data.items
}

/** Salva os depoimentos da home. Lista vazia tira a seção do ar. */
export async function painelSaveDepoimentos(
  senha: string,
  items: PainelDepoimento[],
): Promise<void> {
  const res = await fetch('/api/painel/depoimentos', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${senha}`,
    },
    body: JSON.stringify({ items }),
  })
  if (!res.ok) return parseError(res)
}

/** Sobe fotos pro R2 e devolve as URLs públicas. `folder` = slug do empreendimento. */
export async function painelUpload(
  senha: string,
  files: File[],
  folder?: string,
): Promise<string[]> {
  const fd = new FormData()
  for (const f of files) fd.append('files', f)
  if (folder) fd.append('folder', folder)
  const res = await fetch('/api/painel/upload', {
    method: 'POST',
    headers: { Authorization: `Bearer ${senha}` },
    body: fd,
  })
  if (!res.ok) return parseError(res)
  const data = (await res.json()) as { urls: string[] }
  return data.urls
}

export interface NovoEmp {
  nome: string
  incorporador?: string
  bairro?: string
  cidade?: string
  zona?: string
  endereco?: string
  tipo?: string
  quartos?: string
  area?: string
  vagas?: string
  preco?: string
  entrega?: string
  descricao?: string
  caracteristicas?: string[]
  caracteristicasImovel?: string[]
  fotos?: string[]
}

/** Cria um empreendimento só-site (aparece no catálogo do site). */
export async function painelCreateEmp(
  senha: string,
  emp: NovoEmp,
): Promise<void> {
  const res = await fetch('/api/painel/empreendimentos-site', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${senha}`,
    },
    body: JSON.stringify(emp),
  })
  if (!res.ok) return parseError(res)
}

export interface PainelSiteEmp {
  id: string
  nome: string
  bairro: string
  cidade: string
  zona: string
  incorporador: string
  endereco: string
  tipo: string
  quartos: string
  area: string
  vagas: string
  preco: string
  entrega: string
  descricao: string
  caracteristicas: string[]
  caracteristicasImovel: string[]
  fotos: string[]
}

/**
 * Lista os empreendimentos criados DIRETO no painel (coleção `empreendimentos_site`
 * — não aparecem em /api/painel/empreendimentos, que só lê `conteudo`). Sem isso o
 * painel nunca mostrava o que acabou de ser cadastrado, mesmo já valendo no site.
 */
export async function painelListSiteEmps(
  senha: string,
): Promise<PainelSiteEmp[]> {
  const res = await fetch('/api/painel/empreendimentos-site', {
    headers: { Authorization: `Bearer ${senha}` },
  })
  if (!res.ok) return parseError(res)
  const data = (await res.json()) as { items: PainelSiteEmp[] }
  return data.items
}

/** Edita um empreendimento só-site existente (o id/slug nunca muda). */
export async function painelUpdateSiteEmp(
  senha: string,
  id: string,
  emp: NovoEmp,
): Promise<void> {
  const res = await fetch('/api/painel/empreendimentos-site', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${senha}`,
    },
    body: JSON.stringify({ id, ...emp }),
  })
  if (!res.ok) return parseError(res)
}

/** Apaga um empreendimento só-site. */
export async function painelDeleteSiteEmp(
  senha: string,
  id: string,
): Promise<void> {
  const res = await fetch(
    `/api/painel/empreendimentos-site?id=${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${senha}` },
    },
  )
  if (!res.ok) return parseError(res)
}

/**
 * Sobe um vídeo DIRETO pro R2 e devolve a URL pública.
 *
 * Não passa pelo nosso servidor: /api/painel/video assina uma autorização
 * temporária e o navegador manda os bytes direto pro bucket. É o que permite
 * arquivo grande — o caminho das fotos (painelUpload, via servidor) tem teto
 * de ~32MB imposto pelo Cloud Run.
 *
 * `onProgress` recebe 0..100 (XMLHttpRequest porque `fetch` não expõe progresso
 * de upload). Mesma implementação usada no painel do Prontos.
 */
export async function painelUploadVideo(
  senha: string,
  file: File,
  pasta: string,
  onProgress?: (pct: number) => void,
): Promise<string> {
  const res = await fetch('/api/painel/video', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${senha}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      nome: file.name,
      contentType: file.type,
      tamanho: file.size,
      pasta,
    }),
  })
  if (!res.ok) return parseError(res)
  const { uploadUrl, publicUrl } = (await res.json()) as {
    uploadUrl: string
    publicUrl: string
  }

  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('PUT', uploadUrl, true)
    // TEM que bater com o Content-Type assinado, senão o R2 recusa.
    xhr.setRequestHeader('Content-Type', file.type)
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.round((e.loaded / e.total) * 100))
      }
    }
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300
        ? resolve()
        : reject(
            new PainelError(
              `R2 recusou o upload (HTTP ${xhr.status}). Se for erro de CORS, o bucket precisa liberar PUT desta origem.`,
              xhr.status,
            ),
          )
    xhr.onerror = () =>
      reject(new PainelError('Falha de rede no upload do vídeo.', 0))
    xhr.send(file)
  })

  return publicUrl
}
