import { MONGO_DB, getMongoClient } from '@/lib/mongodb'

/**
 * Conteúdo editorial dos empreendimentos (descrição + características) — coleção
 * `ABY-SITE.conteudo`. Fonte: reaproveitado do site oficial (abyara.com.br) e
 * enriquecido da web (site da incorporadora/portais), sempre com identidade
 * verificada e texto reescrito. Cada doc tem `revisar:true` (editável no futuro
 * painel).
 *
 * A planilha/SDR quase nunca traz `descricao` e nunca traz características; aqui
 * a gente preenche por NOME (o `nome` do doc é o mesmo `name` do SDR que vira
 * `title` do imóvel — casamento exato, sem fuzzy). Só preenche quando o campo
 * original está vazio (a planilha, se um dia trouxer, tem prioridade).
 */
const DB = MONGO_DB
const COLLECTION = 'conteudo'
const TTL = 10 * 60 * 1000 // 10 min

export interface EmpreendimentoContent {
  descricao: string
  caracteristicas: string[]
  /** Características da UNIDADE (varanda, lavabo, etc.) — separado das áreas comuns. */
  caracteristicasImovel: string[]
  /** Coordenadas geocodadas do endereço (p/ plotar no mapa sem geocode no client). */
  lat?: number
  lng?: number
  /** Destaque do banner do empreendimento (editado no painel): preço + frase curta. */
  destaquePreco?: string
  destaqueTexto?: string
  /**
   * Foto de capa escolhida no painel (pedido Ygor 04/08/2026: "deixar no painel
   * adm a opção de trocar a imagem do card"). Quando preenchida, ganha do
   * `imageScore` — que acerta na maioria, mas às vezes escolhe uma foto pior que
   * a que a Abyara quer mostrar. Vazia = segue automático.
   */
  capaUrl?: string
  /**
   * Vídeo do empreendimento (URL no R2), enviado pelo painel. Vazio = sem vídeo.
   * Mora aqui, na camada editorial, porque o empreendimento em si vem da
   * planilha/SDR — só o conteúdo curado é nosso. Sobe direto do navegador pro R2
   * (ver /api/painel/video); aqui guardamos só o link.
   */
  video?: string
}

function norm(s: string): string {
  return (s || '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()
}

let cache: { at: number; data: Map<string, EmpreendimentoContent> } | null =
  null

async function load(): Promise<Map<string, EmpreendimentoContent>> {
  if (cache && Date.now() - cache.at < TTL) return cache.data
  const client = await getMongoClient()
  const docs = await client
    .db(DB)
    .collection(COLLECTION)
    .find(
      {},
      {
        projection: {
          _id: 0,
          nome: 1,
          descricao: 1,
          caracteristicas: 1,
          caracteristicasImovel: 1,
          lat: 1,
          lng: 1,
          capaUrl: 1,
          video: 1,
          destaquePreco: 1,
          destaqueTexto: 1,
        },
      },
    )
    .toArray()

  const asStrings = (v: unknown): string[] =>
    Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []

  const data = new Map<string, EmpreendimentoContent>()
  for (const d of docs) {
    const nome = String((d as { nome?: unknown }).nome ?? '')
    if (!nome) continue
    const lat = (d as { lat?: unknown }).lat
    const lng = (d as { lng?: unknown }).lng
    data.set(norm(nome), {
      descricao: String((d as { descricao?: unknown }).descricao ?? ''),
      caracteristicas: asStrings(
        (d as { caracteristicas?: unknown }).caracteristicas,
      ),
      caracteristicasImovel: asStrings(
        (d as { caracteristicasImovel?: unknown }).caracteristicasImovel,
      ),
      lat: typeof lat === 'number' ? lat : undefined,
      lng: typeof lng === 'number' ? lng : undefined,
      capaUrl: String((d as { capaUrl?: unknown }).capaUrl ?? '') || undefined,
      video: String((d as { video?: unknown }).video ?? '') || undefined,
      destaquePreco:
        String((d as { destaquePreco?: unknown }).destaquePreco ?? '') ||
        undefined,
      destaqueTexto:
        String((d as { destaqueTexto?: unknown }).destaqueTexto ?? '') ||
        undefined,
    })
  }
  cache = { at: Date.now(), data }
  return data
}

/** Derruba o cache em memória — chamado pelo painel após salvar uma edição,
 *  pra mudança aparecer no site na hora (senão esperaria o TTL de 10 min). */
export function invalidateContentCache(): void {
  cache = null
}

/** Nome do empreendimento → conteúdo (descrição + características). Casa exato. */
export async function getContentForNames(
  names: string[],
): Promise<Map<string, EmpreendimentoContent>> {
  const out = new Map<string, EmpreendimentoContent>()
  let data: Map<string, EmpreendimentoContent>
  try {
    data = await load()
  } catch {
    return out // sem Mongo → sem conteúdo (caller mantém o que já tem)
  }
  for (const name of new Set(names)) {
    const c = data.get(norm(name))
    if (c) out.set(name, c)
  }
  return out
}
