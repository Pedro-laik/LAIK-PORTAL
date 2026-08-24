<div align="center">
  <h1 align="center">Portal Laik</h1>
  <p>Portal imobiliário white-label · <strong>github.com/Pedro-laik/LAIK-PORTAL</strong></p>
</div>

---

## O que é

Um portal imobiliário completo em **Next.js 16**: busca por perfil, página de imóvel,
favoritos e visitas, login por OTP no WhatsApp, chat com a assistente de IA (**Laik**)
e um painel administrativo próprio pra curar catálogo, fotos, banners e destaques.

É a versão **genérica** (marca Laik) do portal que roda em produção para a Abyara.
O código é multi-tenant: o que troca entre marcas é a env `NEXT_PUBLIC_TENANT`.

- Quem trabalha neste repo (comandos, deploy, armadilhas): **[`AGENTS.md`](AGENTS.md)**
- Por que ele existe e o que está pendente: **[`docs/CONTEXTO-PORTAL-LAIK.md`](docs/CONTEXTO-PORTAL-LAIK.md)**
- Detalhe das camadas: **[`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)**

## Como rodar localmente

```bash
npm install
npm run dev                    # http://localhost:3000
npm run build && npm start     # valida como produção
```

O tenant é lido em **build time** — trocar exige rebuild:

```bash
NEXT_PUBLIC_TENANT=abyara npx next dev -p 3311
```

## Variáveis de ambiente

Copie [`.env.example`](.env.example) para `.env.local`. O mínimo pra ter catálogo real:

```
NEXT_PUBLIC_TENANT=laik
SDR_SEARCH_URL=...       # Cloud Run sdr-laik
SDR_SEARCH_API_KEY=...   # = SITE_API_KEY no sdr-laik
MONGODB_URI=...          # cluster do ABY-SITE
```

**O site sobe sem nenhuma delas** — os gateways são fail-open. O que acontece:

| Faltando | Efeito |
|---|---|
| `SDR_SEARCH_*` | catálogo cai no `MockPropertyGateway` (imóveis fake) |
| `MONGODB_URI` | sem foto real, conteúdo curado, destaques nem bairros |
| `GOOGLE_MAPS_JS_KEY` | mapa da busca e aba "Mapa" do imóvel não carregam |
| `PAINEL_SENHA` | `/painel` não aceita escrita |

⚠️ Existe mais de um cluster com um banco `ABY-SITE`. O correto é o que tem `imoveis`
no schema `{ projeto, pastas[] }` e as coleções `conteudo`, `config` e `bairros`.
Um cluster antigo tem `imoveis` como `{ filename, url }` e não casa com este código.

**Nunca commite segredo.** As variáveis de runtime moram no Cloud Run.

## Scripts

```bash
npm run dev          # next dev
npm run build        # next build (roda antes de qualquer deploy)
npm run typecheck    # tsc --noEmit --skipLibCheck
npm run lint         # biome check .
npm run test         # vitest run --passWithNoTests
```

## Deploy

Staging no Cloud Run (`laik-staging`, `southamerica-east1`), serviço `lya-portal-laik`.
O comando completo e as armadilhas estão em [`AGENTS.md`](AGENTS.md#deploy) — em
resumo: sempre `builds submit --config cloudbuild.laik.yaml`, nunca
`run deploy --source` (o tenant é build-time e seria ignorado).

## Arquitetura

Clean architecture: `src/domain` (modelos + interfaces) ← `src/infra`
(implementações, config) ← `src/presentation` (páginas e componentes), com
`src/main/factories` montando as páginas e `src/app` como App Router.

O ponto de entrada pra qualquer diferença entre marcas é
[`src/infra/config/tenant.ts`](src/infra/config/tenant.ts).

## Stack

Next.js 16 (App Router) · React · TypeScript · Tailwind · Biome · Vitest ·
MongoDB Atlas · Cloudflare R2 (S3 API) · Google Maps · Cloud Run.
