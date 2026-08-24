import { getTenantConfig } from '@/infra/config/tenant'
import { makePropertyGateway } from '@/main/factories/infra/gateways'
import { type NextRequest, NextResponse } from 'next/server'

/**
 * Redirect das URLs do SITE ANTIGO da Abyara (`/produto/...`) para o portal novo.
 *
 * O site antigo foi desligado de propósito e o domínio passou a servir este
 * portal — mas o Google tem anos de URLs `/produto/...` indexadas e quem clica
 * no resultado caía em 404, perdendo o imóvel e a posição no buscador (medido
 * em 17-18/ago: 791 acessos, 190 URLs distintas, boa parte gente real).
 *
 * Formatos que o site antigo usava (os dois aparecem nos logs) — o
 * empreendimento é sempre o ÚLTIMO segmento:
 *   /produto/<slug>
 *   /produto/<tipo>/<bairro>/<cidade>/<uf>/<slug>
 *
 * É um ROUTE HANDLER, não uma página, de propósito: numa página async o Next
 * envia o cabeçalho antes de terminar a consulta, então `notFound()` responde
 * HTTP 200 com tela de erro (soft-404) — foi medido aqui, e é o mesmo defeito
 * que /imovel/<inexistente> e /projeto/<inexistente> têm hoje. O handler
 * controla o status de verdade: 301 quando acha, 404 quando não acha.
 *
 * COMO RESOLVE: pergunta ao SDR pelo nome (mesmo matcher da Gaby, que conhece
 * as variações de grafia). NÃO usa tabela por semelhança de texto: testando,
 * "splendido-praca-da-arvore" casava com "arvo" (substring de "arvore") e
 * "viva-benx-tatuape-ii" casava com "uape" (substring de "tatuape") — mandar
 * comprador pro produto errado é pior que 404. O SDR recusa esses dois certo.
 */

/**
 * Produtos DIFERENTES que o resolver do SDR confunde. Só entra aqui com prova:
 * no Sigavi cada um tem sua própria roleta (REFERENCIA_MAP do SDR —
 * "arvo teixeira da silva"=5405, "arvo"=5396), então mandar um pro outro
 * entrega o lead ao produto errado. O "Arvo Teixeira da Silva" não está na
 * carteira do site hoje, por isso o resolver cai no "Arvo" mais próximo.
 */
const NAO_REDIRECIONAR = new Set(['arvo-teixeira-da-silva', 'arvo-teixeira'])

/** 404 com corpo mínimo: crawler lê o status, humano tem pra onde ir. */
function naoEncontrado(): NextResponse {
  return new NextResponse(
    `<!doctype html><html lang="pt-br"><head><meta charset="utf-8">` +
      `<title>Empreendimento não encontrado | ${getTenantConfig().branding.name}</title>` +
      `<meta name="robots" content="noindex"></head>` +
      `<body style="font-family:system-ui;max-width:34rem;margin:12vh auto;padding:0 1.5rem;line-height:1.6">` +
      `<h1 style="font-size:1.35rem">Esse empreendimento não está mais no ar</h1>` +
      `<p>Ele pode ter sido vendido ou saído da nossa carteira.</p>` +
      `<p><a href="/busca" style="color:#298ee6;font-weight:600">Ver empreendimentos disponíveis</a>` +
      ` &nbsp;·&nbsp; <a href="/" style="color:#298ee6">Página inicial</a></p>` +
      `</body></html>`,
    {
      status: 404,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        // Não cacheia o erro: se o imóvel voltar pra carteira, o redirect passa
        // a valer na hora em vez de ficar preso no cache do proxy.
        'Cache-Control': 'no-store',
      },
    },
  )
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string[] }> },
) {
  const { slug } = await params
  let alvo = ''
  try {
    alvo = decodeURIComponent(slug.at(-1) ?? '')
      .toLowerCase()
      .trim()
  } catch {
    alvo = (slug.at(-1) ?? '').toLowerCase().trim()
  }

  if (!alvo || NAO_REDIRECIONAR.has(alvo)) return naoEncontrado()

  let destino: string | null = null
  try {
    const p = await makePropertyGateway().getPropertyById(alvo)
    destino = p?.id ?? null
  } catch {
    // SDR indisponível: 404 sem cache — o crawler tenta de novo depois, e não
    // gravamos "não existe" pra um imóvel que só não pôde ser consultado agora.
    return naoEncontrado()
  }

  if (!destino) return naoEncontrado()

  // 301 (permanente): é o que consolida a autoridade da URL antiga na nova.
  //
  // Location RELATIVO de propósito. `NextResponse.redirect` exige URL absoluta e
  // a monta a partir de `request.url`, que dentro do container é o host interno
  // (verificado: saía "http://0.0.0.0:8080/imovel/..."), então atrás do proxy o
  // visitante seria mandado pra um endereço que não existe pra ele. Caminho
  // relativo é válido em HTTP e resolve no domínio que o usuário está usando.
  return new NextResponse(null, {
    status: 301,
    headers: {
      Location: `/imovel/${encodeURIComponent(destino)}`,
      'Cache-Control': 'public, max-age=86400',
    },
  })
}
