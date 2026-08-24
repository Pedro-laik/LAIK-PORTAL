import { getTenantConfig } from '@/infra/config/tenant'
import { MONGO_DB, getMongoClient } from '@/lib/mongodb'

/**
 * Banner da home — configurável no painel (pedido Abyara 05/08/2026 — Ygor:
 * "incluir um banner pela página de destaque"; Eric confirmou em 05/08 que a
 * edição fica no painel administrativo).
 *
 * Guardado em `ABY-SITE.config`, doc `{ key: 'home_banner', banner }` — mesma
 * coleção e mesmo desenho de `AbyaraFeaturedGateway`, pra não inventar um
 * terceiro jeito de guardar config.
 *
 * A home LÊ isto (via /api/banner, público) e o painel ESCREVE (via
 * /api/painel/banner, com senha).
 *
 * ⚠️ A CHAVE É POR TENANT (07/08/2026). Era uma chave só, então o banner subido
 * num site sobrescrevia o do outro — quem publicasse por último apagava a arte do
 * vizinho, sem aviso. É o mesmo bug de `home_featured` (achado em 06/08) e de
 * `home_testimonials`, e a correção é a mesma: Abyara mantém a chave histórica,
 * tenants novos ganham sufixo — assim nada precisa ser migrado.
 *
 * NASCE DESLIGADO: sem imagem cadastrada, `getBanner()` devolve null e a home não
 * renderiza nada. Ninguém vê banner vazio enquanto o marketing não subir a arte.
 */
const DB = MONGO_DB
const COLLECTION = 'config'
const TTL = 60 * 1000 // 1 min

function bannerKey(): string {
  const { tenant } = getTenantConfig()
  return tenant === 'abyara' || tenant === 'kenlo'
    ? 'home_banner'
    : `home_banner_${tenant}`
}

export interface Banner {
  /** URL da imagem (R2, subida pelo /api/painel/upload). Sem ela não há banner. */
  imagem: string
  /** Versão para telas pequenas. Opcional — sem ela, usa a mesma. */
  imagemMobile?: string
  /** Para onde o clique leva. Vazio = banner não clicável. */
  link: string
  /** Texto alternativo — acessibilidade e leitor de tela. */
  alt: string
  /** Interruptor: permite tirar do ar sem apagar o cadastro. */
  ativo: boolean
}

let cache: { at: number; banner: Banner | null } | null = null

const texto = (v: unknown): string => (typeof v === 'string' ? v.trim() : '')

function sanitize(raw: unknown): Banner | null {
  if (!raw || typeof raw !== 'object') return null
  const b = raw as Partial<Banner>
  const imagem = texto(b.imagem)
  // Sem imagem não existe banner — nem meio banner.
  if (!imagem) return null
  return {
    imagem,
    imagemMobile: texto(b.imagemMobile) || undefined,
    link: texto(b.link),
    alt: texto(b.alt),
    ativo: b.ativo !== false,
  }
}

export async function getBanner(): Promise<Banner | null> {
  if (cache && Date.now() - cache.at < TTL) return cache.banner
  try {
    const client = await getMongoClient()
    const doc = await client
      .db(DB)
      .collection(COLLECTION)
      .findOne<{ banner?: unknown }>({ key: bannerKey() })
    const banner = sanitize(doc?.banner)
    cache = { at: Date.now(), banner }
    return banner
  } catch {
    // Mongo fora do ar não pode derrubar a home: devolve o último cache bom.
    return cache?.banner ?? null
  }
}

export async function setBanner(raw: unknown): Promise<Banner | null> {
  const banner = sanitize(raw)
  const key = bannerKey()
  const client = await getMongoClient()
  await client
    .db(DB)
    .collection(COLLECTION)
    .updateOne(
      { key },
      { $set: { key, banner, updatedEm: new Date().toISOString() } },
      { upsert: true },
    )
  cache = { at: Date.now(), banner }
  return banner
}
