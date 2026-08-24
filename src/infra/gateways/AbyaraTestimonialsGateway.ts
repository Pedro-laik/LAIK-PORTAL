import { getTenantConfig } from '@/infra/config/tenant'
import { MONGO_DB, getMongoClient } from '@/lib/mongodb'

/**
 * Depoimentos da home — cadastrados no painel (pedido Abyara 05/08/2026 — Ygor:
 * "incluir área de depoimentos").
 *
 * CONTEXTO: a seção existia com 4 depoimentos INVENTADOS no código (nomes e
 * imobiliárias fictícios, avatar gerado por api.dicebear.com) e foi desligada por
 * isso (`siteSections.depoimentos.enabled = false`). Reabri-la com o texto fixo
 * seria repetir o problema — depoimento fabricado em site institucional de
 * imobiliária. Então a seção volta, mas lendo do banco: o que a Abyara cadastrar
 * é o que aparece.
 *
 * Guardado em `ABY-SITE.config`, doc `{ key: 'home_testimonials', items }` —
 * mesma coleção e desenho de `home_featured` e `home_banner`.
 *
 * ⚠️ A CHAVE É POR TENANT (07/08/2026). Era uma chave só, então os depoimentos
 * dos dois sites viravam a MESMA lista — os dois primeiros depoimentos reais,
 * de compradores de LANÇAMENTOS (Boulevard Praça da Árvore, Cora Pinheiros),
 * apareceriam na home do Abyara Prontos, que vende imóvel pronto. É o mesmo bug
 * que `home_featured` teve (5 imóveis do Prontos ocupando vaga no carrossel do
 * Abyara, achado em 06/08) e a correção é a mesma: Abyara mantém a chave
 * histórica, tenants novos ganham sufixo — assim nada precisa ser migrado.
 *
 * NASCE VAZIO: sem depoimento cadastrado a home não mostra a seção.
 */
const DB = MONGO_DB
const COLLECTION = 'config'
const TTL = 60 * 1000 // 1 min

function testimonialsKey(): string {
  const { tenant } = getTenantConfig()
  return tenant === 'abyara' || tenant === 'kenlo'
    ? 'home_testimonials'
    : `home_testimonials_${tenant}`
}

export interface Testimonial {
  /** Quem falou. Sem nome não é depoimento — é frase solta. */
  nome: string
  /** O depoimento em si. */
  texto: string
  /** Bairro/empreendimento ou "cliente desde 2019" — contexto, opcional. */
  contexto?: string
  /** Foto da pessoa (R2, subida pelo painel). Opcional — sem ela mostra a inicial. */
  foto?: string
}

let cache: { at: number; items: Testimonial[] } | null = null

const texto = (v: unknown): string => (typeof v === 'string' ? v.trim() : '')

function sanitize(raw: unknown): Testimonial[] {
  if (!Array.isArray(raw)) return []
  const out: Testimonial[] = []
  for (const it of raw) {
    const t = it as Partial<Testimonial>
    const nome = texto(t.nome)
    const dep = texto(t.texto)
    // Depoimento sem nome ou sem texto não entra: os dois são o mínimo pra ser
    // atribuível a alguém de verdade.
    if (!nome || !dep) continue
    out.push({
      nome,
      texto: dep,
      contexto: texto(t.contexto) || undefined,
      foto: texto(t.foto) || undefined,
    })
  }
  return out
}

export async function getTestimonials(): Promise<Testimonial[]> {
  if (cache && Date.now() - cache.at < TTL) return cache.items
  try {
    const client = await getMongoClient()
    const doc = await client
      .db(DB)
      .collection(COLLECTION)
      .findOne<{ items?: unknown }>({ key: testimonialsKey() })
    const items = sanitize(doc?.items)
    cache = { at: Date.now(), items }
    return items
  } catch {
    return cache?.items ?? []
  }
}

export async function setTestimonials(raw: unknown): Promise<Testimonial[]> {
  const items = sanitize(raw)
  const key = testimonialsKey()
  const client = await getMongoClient()
  await client
    .db(DB)
    .collection(COLLECTION)
    .updateOne(
      { key },
      { $set: { key, items, updatedEm: new Date().toISOString() } },
      { upsert: true },
    )
  cache = { at: Date.now(), items }
  return items
}
