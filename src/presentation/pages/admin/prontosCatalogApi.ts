/**
 * Cliente do BFF do catálogo Prontos (`/api/painel/catalogo`). A senha do painel
 * vira o Bearer (validada no server contra PAINEL_SENHA). Espelha o shape achatado
 * do ProntosCatalogGateway.
 */
export interface CatalogItem {
  reference: string
  titleSite: string
  type: string
  salePrice: number
  rentPrice: number
  condoPrice: number
  iptu: number
  areaUseful: number
  bedrooms: number
  suites: number
  bathrooms: number
  garages: number
  street: string
  complement: string
  neighborhood: string
  city: string
  state: string
  description: string
  characteristics: string[]
  brokerName: string
  fotos: string[]
  /** URL do vídeo no R2. Vazio => imóvel sem vídeo. */
  video: string
  active: boolean
  source: string
}

export interface CatalogListResult {
  items: CatalogItem[]
  total: number
  page: number
  totalPages: number
}

export interface CatalogListParams {
  page?: number
  perPage?: number
  query?: string
  purpose?: 'comprar' | 'alugar'
  active?: boolean
}

const BASE = '/api/painel/catalogo'

export class CatalogApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
  }
}

async function fail(res: Response): Promise<never> {
  const data = (await res.json().catch(() => ({}))) as { error?: string }
  const msg =
    res.status === 401
      ? 'Senha incorreta.'
      : res.status === 503
        ? 'Painel não configurado (falta PAINEL_SENHA).'
        : res.status === 404
          ? data.error || 'Não encontrado.'
          : data.error || 'Erro ao falar com o servidor.'
  throw new CatalogApiError(msg, res.status)
}

const auth = (senha: string) => ({ Authorization: `Bearer ${senha}` })
const authJson = (senha: string) => ({
  ...auth(senha),
  'Content-Type': 'application/json',
})

export async function catalogList(
  senha: string,
  params: CatalogListParams = {},
): Promise<CatalogListResult> {
  const q = new URLSearchParams()
  q.set('page', String(params.page ?? 1))
  q.set('perPage', String(params.perPage ?? 20))
  if (params.query) q.set('query', params.query)
  if (params.purpose) q.set('purpose', params.purpose)
  if (params.active !== undefined) q.set('active', String(params.active))
  const res = await fetch(`${BASE}?${q.toString()}`, { headers: auth(senha) })
  if (!res.ok) return fail(res)
  return (await res.json()) as CatalogListResult
}

export async function catalogGet(
  senha: string,
  reference: string,
): Promise<CatalogItem> {
  const res = await fetch(`${BASE}?reference=${encodeURIComponent(reference)}`, {
    headers: auth(senha),
  })
  if (!res.ok) return fail(res)
  return (await res.json()) as CatalogItem
}

export async function catalogCreate(
  senha: string,
  patch: Partial<CatalogItem>,
): Promise<CatalogItem> {
  const res = await fetch(BASE, {
    method: 'POST',
    headers: authJson(senha),
    body: JSON.stringify(patch),
  })
  if (!res.ok) return fail(res)
  return (await res.json()) as CatalogItem
}

export async function catalogUpdate(
  senha: string,
  reference: string,
  patch: Partial<CatalogItem>,
): Promise<CatalogItem> {
  const res = await fetch(BASE, {
    method: 'PUT',
    headers: authJson(senha),
    body: JSON.stringify({ reference, ...patch }),
  })
  if (!res.ok) return fail(res)
  return (await res.json()) as CatalogItem
}

export async function catalogSetActive(
  senha: string,
  reference: string,
  active: boolean,
): Promise<void> {
  const res = await fetch(BASE, {
    method: 'PATCH',
    headers: authJson(senha),
    body: JSON.stringify({ reference, active }),
  })
  if (!res.ok) return fail(res)
}

export async function catalogDelete(
  senha: string,
  reference: string,
): Promise<void> {
  const res = await fetch(`${BASE}?reference=${encodeURIComponent(reference)}`, {
    method: 'DELETE',
    headers: auth(senha),
  })
  if (!res.ok) return fail(res)
}

/**
 * Sobe um vídeo DIRETO pro R2 e devolve a URL pública.
 *
 * Não passa pelo nosso servidor: pedimos uma URL assinada em /api/painel/video e
 * o navegador envia os bytes direto pro bucket. É o que permite arquivo grande —
 * o caminho das fotos (via servidor) tem teto de ~32MB do Cloud Run.
 *
 * `onProgress` recebe 0..100. Usa XMLHttpRequest porque `fetch` não expõe
 * progresso de upload.
 */
export async function uploadVideo(
  senha: string,
  file: File,
  pasta: string,
  onProgress?: (pct: number) => void,
): Promise<string> {
  // 1) Pede a autorização (valida senha, formato e tamanho no servidor).
  const res = await fetch('/api/painel/video', {
    method: 'POST',
    headers: authJson(senha),
    body: JSON.stringify({
      nome: file.name,
      contentType: file.type,
      tamanho: file.size,
      pasta,
    }),
  })
  if (!res.ok) return fail(res)
  const { uploadUrl, publicUrl } = (await res.json()) as {
    uploadUrl: string
    publicUrl: string
  }

  // 2) Envia os bytes direto pro R2.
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
            new CatalogApiError(
              `R2 recusou o upload (HTTP ${xhr.status}). Se for erro de CORS, o bucket precisa liberar PUT desta origem.`,
              xhr.status,
            ),
          )
    xhr.onerror = () =>
      reject(
        new CatalogApiError(
          'Falha de rede no upload. Verifique a conexão (ou o CORS do bucket).',
          0,
        ),
      )
    xhr.send(file)
  })

  return publicUrl
}
