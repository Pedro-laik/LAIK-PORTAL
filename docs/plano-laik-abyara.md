# Plano Geral — Sites Laik + Abyara + Gaby no Portal (v3)

> **Propósito:** plano de trabalho e separação Pedro/Eric pro front `new-lya-portal` (vira os sites Laik e Abyara multi-tenant) + Gaby como chat web.
> **Data:** 2026-06-09 · **v3:** Abyara já com **dado real no ar** (dev). Correção de arquitetura + tarefas do Eric.
> **Sem credenciais** no doc (ficam no cofre / `.env.local`, que é **gitignored**). Contratos: [`docs/apis-laik-contratos.md`](apis-laik-contratos.md).

---

## 0. STATUS ATUAL — o que já está PRONTO ✅
- **P1** ✅ APIs Cloud Run mapeadas/validadas (contratos em `apis-laik-contratos.md`).
- **E1** ✅ multi-tenancy: `src/infra/config/tenant.ts` (`getTenantConfig()`), factories `makePropertyGateway`/`makeLeadsGateway`. (Eric + ajustes)
- **`@kenlo/design-system` REMOVIDO** ✅ do front (era registry privado): `@import "tailwindcss"` direto + shim de toast local; `react-toastify@10` virou dep direta. Build/typecheck verdes.
- **P2** ✅ decisões travadas (segredos + lead). 
- **🎉 ABYARA COM DADO REAL (dev)** ✅: `/busca` → `/api/properties` → `AbyaraPropertyGateway` → **SDR_LAIK** (`/site/properties/*`) → **planilha Abyara**. Validado: 228 imóveis em Moema. Commits: site `e2825cb`; SDR_LAIK `a40b178` (deployado `sdr-laik`, sa-east1).
- **🤖 G1 — GABY REAL NO CHAT** ✅ (dev + **deployado em prod**): chat → `/api/chat` (BFF, apikey server-side) → **SDR_LAIK `/site/chat`** → pipeline REAL da Gaby em modo `_channel='web'`. Deploy rev **`sdr-laik-00314-k2c`** (100% tráfego, `/health` OK). **Smoke test OK** (achou "Composite" em Moema, multi-turno funciona). Commits: site `1aa92d3`; SDR_LAIK `7c3ac40` + fix `9095a8f` (clona `opConfig` — `_channel='web'` vazava pro WhatsApp via singleton). **Sem Sigavi/descarte/handoff no web** — 3 guards verificados no código deployado. ⚠️ **Cosmético:** no gatilho de handoff a Gaby ainda *diz* "enviei pro consultor" (texto do LLM, **zero efeito real** — nada vai pro Sigavi); afinar o `sdrSystemPrompt` pro canal web depois.

---

## 1. Correção de arquitetura (IMPORTANTE — muda a v2)
**A fonte de imóveis é POR TENANT** (não é "um gateway só"):

| Tenant | Fonte de imóveis | Como | Estado |
|---|---|---|---|
| **Abyara** | **Google Sheet** (a mesma da Gaby) | endpoint `/site/properties/*` no **SDR_LAIK** (sa-east1) que reusa a busca da Gaby | ✅ **ligado** |
| **Laik** | **API Cloud Run** (Orulo, `building-search-with-pagination`) | `LaikPropertyGateway` (P3) | ⏳ a fazer |
| kenlo | mock/legado | — | — |

Imagens (todos): banco **`ABY-SITE`** (Mongo) → Cloudflare R2 (`pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev`), collections `Baner`/`Destaque`/`Imagens`/`imoveis` (`{_id,filename,url}`, **sem FK** → match por nome).

```
ABYARA:  /busca → /api/properties → AbyaraPropertyGateway → [SDR_LAIK /site/*] → planilha Abyara   ✅
LAIK:    /busca → /api/properties → LaikPropertyGateway   → [API Cloud Run /building-search]        ⏳ (P3)
IMAGENS: ABY-SITE (Mongo) → R2 (match por nome do empreendimento)                                   ⏳ (E4)
```

---

## 2. 🎯 TAREFAS DO ERIC (o que falta — começar por aqui)
> Contexto: o dado real da Abyara **já está fluindo**. O `AbyaraPropertyGateway` devolve `IProperty` pronto — **o Eric não mexe em dado**, foca em **visual + deploy**. `getTenantConfig()` já existe com `branding` pra consumir.
>
> ✅ **E2 (branding) e E4 (imagens — MVP) já FEITOS** (commits `06d8efa`, `21a3be2`). **Falta do Eric agora: E5 (páginas estáticas) + E8/E9 (deploy/Cloudflare).**

### E2 — Branding por tenant ✅ FEITO (commit `06d8efa`)
> Restante (TODO): confirmar o **hex oficial** da marca e colocar o **logo** em `/public` (campo `logoSrc` no `tenant.ts`).
Hoje o site mostra dado real mas com cara da **Kenlo/"MOBI"**. 
- Trocar logo, cores, nome e rodapé por tenant, lendo de `getTenantConfig().branding` (preencher os valores reais da Abyara em `tenant.ts`).
- Remover hardcode "MOBI"/Kenlo de `presentation/components/Navbar`, `Footer`, `Logo` e `home/components/Navbar`.
- **Aceite:** com `NEXT_PUBLIC_TENANT=abyara`, o site abre com a identidade visual da Abyara.

### E4 — Imagens ✅ FEITO — MVP (commit `21a3be2`)
⚠️ Match foto↔imóvel por filename **se mostrou inviável**: o `ABY-SITE.imoveis` é um balde flat (~42% hash/UUID, ~34% código de tipo de foto tipo `003_Acess`, ~24% IDs numéricos) — **sem nome de empreendimento e sem FK**. Resolvido pelo **caminho viável (MVP)**:
- Componente `PropertyImage` com **placeholder de marca** quando `image` vem vazio + botão **"Ver apresentação"** (PDF da planilha via `presentationUrl`).
- **Dedupe por empreendimento** no `AbyaraPropertyConverter` (1 card por obra, `typologyCount`, menor preço/área como "a partir de").
- Home com imagens reais de `Baner`/`Destaque` (R2); `remotePatterns` do R2 no `next.config.ts`.
- **Pendência (mapear depois):** **foto real por imóvel** precisa de uma **fonte** (o filename não associa). Ver seção 6.

### E5 — Páginas estáticas Abyara
- Institucional/história, endereços das lojas, links/telefones do rodapé (hoje são placeholders/vazios).

### E8 / E9 — Deploy / Cloudflare
- **E8:** roteamento de domínio → tenant (host `abyara...` → `NEXT_PUBLIC_TENANT=abyara`).
- **E9:** pipeline de deploy do site por tenant, com **secrets no CI** (`SDR_SEARCH_URL`, `SDR_SEARCH_API_KEY`, etc.). ⚠️ **Nunca commitar `.env.local`** (é segredo; já está no `.gitignore`).

### Depois (dependem do Pedro)
- **E6** wire tenant Laik + branding Laik → depende do **P3-Laik** (Pedro).
- **E7** plugar o chat real no `/lya` → **G1 já FEITO** (adaptador `SiteChatService` + BFF `/api/chat` no Abyara). Pro tenant Laik, reusar o mesmo padrão apontando pro `/site/chat`.

### O que já está pronto pro Eric usar
- `getTenantConfig()` em `tenant.ts` (tenants `abyara`/`laik`/`kenlo`, com `branding`).
- `AbyaraPropertyGateway` devolvendo `IProperty` real (não precisa tocar em dado).
- `.env.local` já configurado em dev (`NEXT_PUBLIC_TENANT=abyara` + `SDR_SEARCH_*`). **Não commitar.**

---

## 3. Tarefas do Pedro (o que falta)
- **P3-Laik** — `LaikPropertyGateway` + converter (API Cloud Run `building-search-with-pagination`) pro tenant **Laik**. (Abyara já resolvida pela planilha.)
- **P4** — ingestão de **lead do site** → `laik_crm.leads` (`source_type='site'`) → Gaby → Sigavi. **Captura é nova** (site nunca teve; Meta era a única origem). Provável endpoint/n8n novo.
- **Gaby no site (C)** — **G1** ✅ FEITO + DEPLOYADO (`/site/chat` síncrono, modo web, guards anti-Sigavi; rev `sdr-laik-00314-k2c`). **G2** mapear ids → **cards estruturados** no chat (hoje responde só em texto) — pendente. **Fast-follow:** afinar prompt web pra Gaby não dizer "transferi pro corretor".
- **P5/P6/P7** — visitas/like/auth pro tenant que precisar (Laik) — endpoints Cloud Run já existem; auth é escrita, validar antes.
- **Fast-follow prod:** single-flight no `getTabRows` do SDR_LAIK (protege a Gaby de burst de tráfego do site).

---

## 4. Decisões travadas
1. **Divisão por camada:** Pedro = integração/IA/dados; Eric = front/branding/imagens/deploy.
2. **Fonte por tenant:** Abyara = planilha via SDR_LAIK; Laik = API Cloud Run; Kenlo = legado.
3. **`@kenlo/design-system` fora** do front (Tailwind direto).
4. **URL de cada serviço = env var** (eu-west1/us-central1 serão refeitos no Brasil; sa-east1 fica).
5. **Lead do site → `laik_crm`** (Gaby/Sigavi), `source_type='site'`. Kenlo dropado.
6. **Segredos nunca no client** (só BFF/server-side); `.env.local` gitignored; deploy via secrets no CI.

---

## 5. Riscos / avisos
- 🔐 **Rotacionar a service account `gaby-sheets-reader`** (foi exposta num chat) — ela vive no SDR_LAIK, não no site.
- **Match foto↔imóvel por nome** é frágil (sem FK) — pode faltar foto pra alguns; tratar fallback.
- **Cota do Sheets compartilhada com a Gaby:** tráfego do site no cache-miss pode respingar na Gaby → fast-follow single-flight no `getTabRows`.
- **`SITE_API_KEY`** tem que estar no Cloud Run do `sdr-laik` (já setada) — sem ela, `/site/*` dá 500 (não afeta a Gaby).
## 6. Atualizacao 2026-06-10 (MVP 12/06)

- Foco deste corte: **Abyara**. Laik/P3 fica fora do MVP.
- **E4 fechado pelo caminho viavel:** como `ABY-SITE.imoveis` nao tem FK confiavel foto->imovel, cards usam placeholder de marca quando `image` vem vazio e mostram **Ver apresentacao** usando o PDF da planilha (`link`).
- Home usa imagens reais curadas de `Baner`/`Destaque` no R2.
- `AbyaraPropertyGateway` deduplica tipologias para mostrar 1 card por empreendimento e preserva `typologyCount`.
