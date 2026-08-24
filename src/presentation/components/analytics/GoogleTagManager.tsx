/**
 * Google Tag Manager (pedido Pedro 17/08/2026 — mapear navegação, campanhas etc.)
 *
 * Container criado pelo Erick em 17/08 na conta corporativa: GTM-M83Z9FR6
 * (padrão pros dois tenants — o ID é público, sai no HTML de todo jeito).
 * A env `GTM_CONTAINER_ID` sobrescreve em runtime (layout é Server Component):
 * se um dia o Prontos quiser container próprio, é setar a env no Cloud Run
 * daquele serviço e reiniciar — sem rebuild, sem mexer em código.
 *
 * Snippet oficial do GTM em duas partes: script no <head> e <noscript> logo
 * após abrir o <body>. Implementado na mão (next/script) pra não puxar
 * dependência nova só pra isso.
 */
import Script from 'next/script'

const GTM_ID = process.env.GTM_CONTAINER_ID || 'GTM-M83Z9FR6'

/** Parte 1 — script principal, vai no <head>. */
export function GtmHeadScript() {
  if (!GTM_ID) return null
  return (
    <Script id="gtm-base" strategy="afterInteractive">
      {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','${GTM_ID}');`}
    </Script>
  )
}

/** Parte 2 — fallback sem JS, vai logo após abrir o <body>. */
export function GtmNoScript() {
  if (!GTM_ID) return null
  return (
    <noscript>
      <iframe
        src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
        height="0"
        width="0"
        style={{ display: 'none', visibility: 'hidden' }}
        title="Google Tag Manager"
      />
    </noscript>
  )
}
