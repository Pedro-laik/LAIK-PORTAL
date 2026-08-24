import { getTenantConfig } from '@/infra/config/tenant'
import { invalidateProntosCatalogCache } from '@/infra/gateways/ProntosPropertyGateway'
import { MONGO_DB, getMongoClient } from '@/lib/mongodb'
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { type NextRequest, NextResponse } from 'next/server'

/**
 * Sync automático Kenlo → Mongo (`catalogo_imoveis_prontos`), disparado por
 * Cloud Scheduler a cada ~15-30min. Substitui rodar `scripts/ingest-kenlo-to-r2.mjs`
 * à mão — mesma lógica (fotos no R2, doc canônico, idempotente por `reference`),
 * portada pra rodar dentro do próprio serviço.
 *
 * NUNCA toca em `active_override` nem `title_site` — são do painel. O sync só
 * escreve os campos que vêm da Kenlo (preço, quartos, endereço, fotos, `active`
 * cru = presença no feed). Ver ProntosCatalogGateway (o porquê do campo separado).
 *
 * Docs com `source: 'painel'` (criados no painel, reference `SITE-...`) nunca
 * batem com nenhum `reference` da Kenlo — o sync não os toca.
 *
 * Auth: header `Authorization: Bearer <CRON_SECRET>`. Só roda no tenant prontos.
 */
export const maxDuration = 800

const DB = process.env.PRONTOS_MONGO_DB || MONGO_DB
const COLLECTION = process.env.PRONTOS_COLLECTION || 'catalogo_imoveis_prontos'
const LOCK_ID = 'kenlo_sync_lock'
const LOCK_TTL_MS = 15 * 60 * 1000 // 15min — maior que o intervalo do scheduler

interface KenloPhoto {
  serving?: string
  big?: string
  small?: string
  photo_highlight?: boolean
}

interface KenloHit {
  id: number
  property_reference?: string
  property_abbreviation_reference?: string
  property_description?: string
  usage_type?: string
  usage?: string
  is_sale?: boolean
  is_rent?: boolean
  sale_price?: number
  rent_price?: number
  sale_average_price?: number
  condo_price?: number
  municipal_property_tax?: number
  area_useful?: number
  area_built?: number
  area?: number
  area_label?: string
  beds?: number
  bedroom_bath?: number
  bathrooms?: number
  total_garages?: number
  garages?: number
  location_street_address?: string
  location_add_on_address?: string
  location_neighborhood?: string
  location_city?: string
  location_state?: string
  location_zipcode?: string
  location_latitude?: number
  location_longitude?: number
  enterprise?: string
  enterprise_id?: string
  brokers?: { broker_id: string; broker_name: string }[]
  property_characteristics?: unknown[]
  status?: string
  published_on_site?: boolean
  has_proposal?: boolean
  has_negotiation?: boolean
  photos?: KenloPhoto[]
  register_date?: string
  updated_date?: string
}

function checkAuth(request: NextRequest): NextResponse | null {
  const secret = process.env.CRON_SECRET
  if (!secret) {
    return NextResponse.json({ error: 'cron_nao_configurado' }, { status: 503 })
  }
  if (request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'nao_autorizado' }, { status: 401 })
  }
  return null
}

/**
 * Escolhe a MAIOR variante da foto.
 *
 * ⚠️ A ordem estava `serving → big → small` porque o script original assumiu que
 * `serving` era o original. NÃO É: as fotos ingeridas com essa ordem ficaram em
 * 512x341 (medido em 07/08/2026 nos destaques do site). O carrossel mostra a
 * 1440px, então o navegador ampliava 3x — daí a reclamação de "imagem sem
 * qualidade". `big` é a variante grande (1920 segundo a doc da Kenlo).
 *
 * Fotos já ingeridas em 512px NÃO se corrigem sozinhas: o sync pula o imóvel
 * quando a contagem de fotos bate (ver `stats.pulados`). Pra recuperar as
 * antigas é preciso rodar com --force / limpar `fotos_count`.
 */
function bestPhotoUrl(photo: KenloPhoto): string | null {
  return photo.big || photo.serving || photo.small || null
}

function kenloUserInfo(): string {
  return Buffer.from(
    JSON.stringify({
      email: process.env.KENLO_USER_EMAIL,
      id_imob: String(process.env.KENLO_AGENCY_ID),
      id_user: Number(process.env.KENLO_USER_ID || '17579'),
      id_profile: Number(process.env.KENLO_PROFILE_ID || '1'),
    }),
  ).toString('base64')
}

/** 1 tentativa da Kenlo. Sem retry — quem chama decide (kenloGetWithRetry). */
async function kenloGetOnce(
  path: string,
): Promise<{ total: number; hits: KenloHit[] }> {
  const res = await fetch(`https://imob-api.kenlo-open.com${path}`, {
    headers: {
      'X-API-Key': process.env.KENLO_API_KEY || '',
      'x-user-info': kenloUserInfo(),
    },
    signal: AbortSignal.timeout(60_000),
  })
  if (!res.ok) {
    throw new Error(
      `Kenlo ${res.status} em ${path}: ${(await res.text()).slice(0, 200)}`,
    )
  }
  return res.json()
}

/** A Kenlo é flaky (504/timeout esporádico observado em produção) — isso roda
 *  sem supervisão numa agenda, então tenta de novo antes de desistir da página. */
async function kenloGet(
  path: string,
  tries = 4,
): Promise<{ total: number; hits: KenloHit[] }> {
  let lastErr: unknown
  for (let i = 0; i < tries; i++) {
    try {
      return await kenloGetOnce(path)
    } catch (e) {
      lastErr = e
      if (i < tries - 1) await new Promise((r) => setTimeout(r, 1000 * 2 ** i))
    }
  }
  throw lastErr
}

async function fetchAllListings(): Promise<KenloHit[]> {
  const perPage = 100
  let page = 0
  const all: KenloHit[] = []
  while (true) {
    const j = await kenloGet(
      `/v1/listings?scope=agency&per_page=${perPage}&page_num=${page}`,
    )
    const hits = j.hits || []
    if (!hits.length) break
    all.push(...hits)
    page++
    if (all.length >= j.total || page > 50) break
  }
  return all
}

let s3: S3Client | null = null
function getS3(): S3Client {
  if (!s3) {
    s3 = new S3Client({
      region: 'auto',
      endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID || '',
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY || '',
      },
    })
  }
  return s3
}

function publicUrl(key: string): string {
  const base = process.env.R2_PUBLIC_BASE_URL || ''
  return `${base.replace(/\/$/, '')}/${key}`
}

function extFromContentType(ct: string | null): string {
  if (!ct) return 'jpg'
  if (ct.includes('png')) return 'png'
  if (ct.includes('webp')) return 'webp'
  if (ct.includes('gif')) return 'gif'
  return 'jpg'
}

async function uploadPhoto(
  ref: string,
  index: number,
  srcUrl: string,
): Promise<{ r2_url: string; order: number; source_url: string } | null> {
  try {
    const res = await fetch(srcUrl, { signal: AbortSignal.timeout(30_000) })
    if (!res.ok) return null
    const ct = res.headers.get('content-type')
    const key = `catalogo/${ref}/${index}.${extFromContentType(ct)}`
    const buf = new Uint8Array(await res.arrayBuffer())
    await getS3().send(
      new PutObjectCommand({
        Bucket: process.env.R2_BUCKET,
        Key: key,
        Body: buf,
        ContentType: ct || 'image/jpeg',
      }),
    )
    return { r2_url: publicUrl(key), order: index, source_url: srcUrl }
  } catch {
    return null
  }
}

/** Doc canônico (mesmo shape do ingest-kenlo-to-r2.mjs). NUNCA inclui
 *  active_override/title_site — campos exclusivos do painel. */
function toDoc(h: KenloHit, fotos: { r2_url: string; order: number }[]) {
  const ref = h.property_reference || String(h.id)
  // `area` + `area_label` é o que a tela da Kenlo mostra; `area_useful` fica
  // fossilizado quando a área é corrigida depois (431/700 divergiam em 21/08).
  const areaLabel = String(h.area_label || '').toLowerCase()
  const areaUseful =
    areaLabel.startsWith('út') || areaLabel.startsWith('ut')
      ? h.area || h.area_useful || 0
      : h.area_useful || h.area || 0
  return {
    reference: ref,
    id_kenlo: h.id,
    abbreviation: h.property_abbreviation_reference || null,
    title: h.property_description
      ? String(h.property_description).split('\n')[0].slice(0, 200)
      : null,
    type: h.usage_type || null,
    usage: h.usage || null,
    transaction: {
      sale: (h.sale_price || 0) > 0,
      rent: (h.rent_price || 0) > 0,
    },
    price: {
      sale: h.sale_price || 0,
      rent: h.rent_price || 0,
      sale_avg_m2: h.sale_average_price || 0,
      condo: h.condo_price || 0,
      iptu: h.municipal_property_tax || 0,
    },
    area: { useful: areaUseful, built: h.area_built || 0 },
    rooms: {
      bedrooms: h.beds || 0,
      suites: h.bedroom_bath || 0,
      bathrooms: h.bathrooms || 0,
      garages: h.total_garages || h.garages || 0,
    },
    address: {
      street: h.location_street_address || null,
      complement: h.location_add_on_address || null,
      neighborhood: h.location_neighborhood || null,
      city: h.location_city || null,
      state: h.location_state || null,
      zipcode: h.location_zipcode || null,
      lat: h.location_latitude || 0,
      lng: h.location_longitude || 0,
    },
    enterprise: h.enterprise
      ? { id: h.enterprise_id || null, name: h.enterprise }
      : null,
    broker: h.brokers?.[0]
      ? { id: h.brokers[0].broker_id, name: h.brokers[0].broker_name }
      : null,
    description: h.property_description || null,
    characteristics: h.property_characteristics || [],
    status: h.status || null,
    active: true,
    published_on_site: !!h.published_on_site,
    has_proposal: !!h.has_proposal,
    has_negotiation: !!h.has_negotiation,
    fotos,
    fotos_count: fotos.length,
    source: 'kenlo',
    kenlo_register_date: h.register_date || null,
    kenlo_updated_date: h.updated_date || null,
    synced_at: new Date(),
  }
}

export async function POST(request: NextRequest) {
  const denied = checkAuth(request)
  if (denied) return denied
  if (getTenantConfig().tenant !== 'prontos') {
    return NextResponse.json(
      { error: 'rota_disponivel_apenas_no_tenant_prontos' },
      { status: 404 },
    )
  }

  const client = await getMongoClient()
  const coll = client.db(DB).collection(COLLECTION)
  const locks = client.db(DB).collection('sync_locks')

  // Lock simples com TTL — evita duas execuções simultâneas (retry do
  // scheduler, disparo manual em cima da hora, etc.).
  const now = new Date()
  const lockRes = await locks.updateOne(
    {
      _id: LOCK_ID,
      $or: [{ lockedUntil: { $lt: now } }, { lockedUntil: { $exists: false } }],
    } as never,
    { $set: { lockedUntil: new Date(now.getTime() + LOCK_TTL_MS) } },
    { upsert: true },
  )
  if (lockRes.matchedCount === 0 && lockRes.upsertedCount === 0) {
    return NextResponse.json({ error: 'sync_ja_em_andamento' }, { status: 409 })
  }

  const stats = {
    imoveis: 0,
    pulados: 0,
    erros: 0,
    fotosSubidas: 0,
    inativados: 0,
  }
  try {
    const hits = await fetchAllListings()

    for (const h of hits) {
      const ref = h.property_reference || String(h.id)
      const photos = (h.photos || []).filter((p) => bestPhotoUrl(p))
      try {
        const existing = await coll.findOne(
          { reference: ref },
          { projection: { fotos_count: 1 } },
        )
        if (
          existing &&
          existing.fotos_count === photos.length &&
          photos.length > 0
        ) {
          // Fotos iguais — mas os DADOS (preço, área etc.) podem ter mudado na
          // Kenlo, então atualizam sempre. NÃO toca active_override/title_site.
          const doc: Partial<ReturnType<typeof toDoc>> = toDoc(h, [])
          delete doc.fotos
          delete doc.fotos_count
          await coll.updateOne(
            { reference: ref },
            { $set: { ...doc, active: true } },
          )
          stats.pulados++
          continue
        }

        const uploaded = await Promise.all(
          photos.map((p, i) => uploadPhoto(ref, i, bestPhotoUrl(p) as string)),
        )
        const fotos = uploaded
          .filter(
            (f): f is { r2_url: string; order: number; source_url: string } =>
              !!f,
          )
          .sort((a, b) => a.order - b.order)
        stats.fotosSubidas += fotos.length

        const doc = toDoc(h, fotos)
        await coll.updateOne(
          { reference: ref },
          { $set: doc, $setOnInsert: { created_at: new Date() } },
          { upsert: true },
        )
        stats.imoveis++
      } catch (e) {
        stats.erros++
        console.error('[sync-prontos] erro no imóvel', ref, e)
      }
    }

    // Imóveis que saíram do feed da Kenlo → active:false (não apaga; o override
    // do painel, se existir, continua mandando na exibição).
    const refs = hits.map((h) => h.property_reference || String(h.id))
    const stale = await coll.updateMany(
      { source: 'kenlo', reference: { $nin: refs } },
      {
        $set: {
          active: false,
          inactive_since: new Date(),
          synced_at: new Date(),
        },
      },
    )
    stats.inativados = stale.modifiedCount

    invalidateProntosCatalogCache()
    return NextResponse.json({ ok: true, ...stats, total_kenlo: hits.length })
  } catch (error) {
    console.error('[sync-prontos] erro geral', error)
    return NextResponse.json(
      { error: 'erro_no_sync', ...stats },
      { status: 500 },
    )
  } finally {
    await locks.updateOne({ _id: LOCK_ID } as never, {
      $set: { lockedUntil: new Date() },
    })
  }
}
