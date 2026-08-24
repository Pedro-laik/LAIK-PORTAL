# AGENTS.md — Portal Laik (white-label)

Doc canônico pra agentes (Claude / Codex / Gemini). Só o que é load-bearing.
Como este repo nasceu e o que ele NÃO é: [`docs/CONTEXTO-PORTAL-LAIK.md`](docs/CONTEXTO-PORTAL-LAIK.md).
Detalhe técnico das camadas: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md). Setup e env: [`README.md`](README.md).

> Idioma: este repo é documentado e comentado em **português**, de ponta a ponta —
> herdado do portal de origem, onde há ~200 comentários PT-BR no código. Misturar
> dois idiomas é pior que a regra. Commits seguem o padrão (subject em inglês).

## O que é este repo

**Uma cópia genérica (white-label) do portal imobiliário**, marcada como **Laik**.
O código veio do repo `new-lya-portal`, que serve os dois sites da Abyara.

Aqui o tenant padrão é `laik`: marca Laik, assistente **Laik**. Os **imóveis são os
da Abyara** — o portal lê o mesmo catálogo de lançamentos, pelo mesmo SDR. Ou seja:
**dados de cliente, marca e IA da Laik.** Foi decisão de produto, não acidente.

| | Portal Laik (este repo) |
|---|---|
| tenant | `laik` (é o `DEFAULT_TENANT`) |
| serviço Cloud Run | `lya-portal-laik` (staging) |
| assistente | **Laik** (`/laik-avatar.svg`) |
| catálogo | lançamentos da Abyara, via `sdr-laik` |
| abas da home | Breve Lançamento / Lançamentos / Em obras / Prontos |
| institucional | **nenhum** — sem `/30-anos`, sem `/lojas` |

Os tenants `abyara`, `prontos` e `kenlo` continuam no registry porque o código é
compartilhado, mas **este repo não deploya nenhum deles** — os `cloudbuild` deles
foram removidos de propósito (ver armadilha 1).

## Comandos

```bash
npm run dev          # next dev
npm run build        # next build  (roda antes de qualquer deploy)
npm run typecheck    # tsc --noEmit --skipLibCheck
npm run lint         # biome check .
npm run test         # vitest run --passWithNoTests
```

O tenant é lido em **build/compile time**. Pra rodar local como outro tenant:

```bash
NEXT_PUBLIC_TENANT=abyara npx next dev -p 3311
```

## Deploy

**Sempre `builds submit --config`, nunca `run deploy --source`.** Motivo na armadilha 2.

```bash
gcloud.cmd builds submit --config cloudbuild.laik.yaml --region southamerica-east1 --project laik-staging --account eric-deployer@laik-staging.iam.gserviceaccount.com
```

- `gcloud.cmd`, não `gcloud` — o wrapper `.ps1` está bloqueado por execution policy nesta máquina.
- Use a **service account** `eric-deployer@...`. Contas humanas (`pedro@laik.com.br`,
  `ygor@laik.com.br`) exigem reauth interativo e travam o deploy no meio.
- Conferir a revisão viva depois:
  `gcloud.cmd run services describe lya-portal-laik --region southamerica-east1 --project laik-staging --format="value(status.latestReadyRevisionName)"`
- Segredo de runtime entra **depois**, com `--update-env-vars` (merge). **Nunca
  `--set-env-vars`** — ele apaga tudo que não foi listado.

## Armadilhas — cada uma custou tempo de verdade

1. **Este repo NÃO deploya Abyara nem Prontos.** Os arquivos `cloudbuild.abyara.yaml`,
   `cloudbuild.prontos.yaml` e `cloudbuild.ingest.yaml` foram **apagados** na cópia.
   Rodar um deles daqui subiria ESTE código por cima da **produção da Abyara**.
   Se precisar mexer nos sites da Abyara, use o repo `new-lya-portal`.
2. **`NEXT_PUBLIC_TENANT` é build-time.** O Next inlina o valor no bundle do client.
   `--set-build-env-vars` só funciona no caminho buildpacks; com Dockerfile ele é
   **silenciosamente ignorado** e o build cai no `ARG` default. Por isso o
   `cloudbuild.laik.yaml` passa `--build-arg`. Assinatura pra saber qual caminho
   rodou: `services/<svc>/*.zip` = `run deploy --source` (errado);
   `source/*.tgz` = `builds submit --config` (certo).
3. **Nunca termine um comando `gcloud` com `| tail`.** O pipe mascara o exit code e
   um deploy que falhou parece ter dado certo. Redirecione pra arquivo e teste `$?`.
4. **A identidade do assistente é só nossa.** O BFF `/api/chat` escolhe o SDR pela
   **URL**, e **não manda** o nome do assistente pro upstream. Por isso deu pra
   criar a assistente Laik sem tocar em serviço nenhum: ela roteia pro mesmo
   `sdr-laik` da Gaby.
5. **`AssistantKey` é a fonte única — não recrie a união inline.** O código de
   origem tinha a união `gaby | may` copiada em 4 arquivos, e a assistente Laik
   simplesmente não existia neles. Use `AssistantKey`, `assistantIdentity()` e `isAssistantKey()`.
   Nunca remapeie nome/avatar de assistente com ternário dentro de componente.
6. **Conteúdo institucional é do CLIENTE, e mora em `institutional` no tenant.**
   Hero (imagem/headline/subheadline), `/30-anos`, `/lojas` e o corpo do `/sobre`
   saem de lá. Antes eram `tenant === 'prontos' ? ... : <Abyara>`, e o "else" fazia
   qualquer tenant novo publicar o institucional de outra empresa.
7. **Nunca invente dado institucional.** Número de imóveis vendidos, clientes,
   unidades, VGV, CRECI, CNPJ, ano de fundação: **só com fonte confirmada**. O
   `/sobre` do laik tem `stats: []` de propósito e a seção some sozinha. Esse erro
   já aconteceu no projeto de origem e foi o mais caro dele.
8. **`/privacidade` do laik é um aviso PENDENTE, não o da Abyara.** O documento da
   Abyara nomeia a Quantum Partners como controladora e `dpo@abyara.com.br`.
   Publicar isso sob outra marca é declarar controlador errado num documento de
   LGPD. Ver a pendência jurídica no doc de contexto.
9. **`crmHandoff: false` no laik — demo NÃO vira lead no Sigavi.** O chat conversa
   normal, mas o BFF `/api/chat` não repassa `authenticated`/nome/telefone pro SDR,
   que é o gatilho do handoff, e engole o `needsLogin` (senão o painel pediria login
   em loop pra destravar algo que nunca destrava). A trava é no SERVIDOR de
   propósito: o client manda o que quiser. Os outros caminhos de lead já são
   inofensivos — `makeLeadsGateway()` devolve `StubLeadsGateway`, que só loga.
10. **Chaves de conteúdo são por tenant.** `home_featured_laik`, `home_banner_laik` —
   o laik tem as próprias e **não** encosta nas da Abyara. Consequência: o carrossel
   e o banner da home nascem **vazios** até alguém curar no `/painel`.
11. **`main` deste repo é do GitHub** (`Pedro-laik/LAIK-PORTAL`), diferente do repo
    de origem (GitLab). Não confunda os remotes.
12. **PowerShell é o shell primário.** Sem quebra de linha com barra invertida, sem
    here-string bash. Comando de uma linha só. Pipe, acento circunflexo e `&` dentro
    de `--update-env-vars` quebram — use `--env-vars-file` com YAML.
13. **Fim de linha é LF**, fixado no `.gitattributes`. A cópia inicial veio em CRLF
    e o Biome acusou ~170 erros de formato em arquivo que ninguém tinha tocado.

## Banco (importante)

O portal Laik **não lê mais o cluster da Abyara**. Lê `laik_portal_site`, um banco
no cluster da **Laik** (`laikbr`) com uma CÓPIA do catálogo — sandbox para o time
externo (wegile) mexer sem alcançar produção.

- Qual banco é lido sai de `MONGODB_DB` (`src/lib/mongodb.ts` → `MONGO_DB`),
  padrão `ABY-SITE`. No serviço `lya-portal-laik` está `laik_portal_site`.
- Recopiar: `scripts/copiar-catalogo-para-laik.mjs` (dry-run por padrão).
- ⚠️ **O mesmo cluster hospeda `laik_crm`, com leads e conversas reais (PII).**
  O usuário do Atlas do time externo tem que ser `readWrite` **restrito a
  `laik_portal_site`**. `readWriteAnyDatabase` derruba a proteção inteira.
- A cópia é um **retrato**, não um espelho: não há sync. Mudança feita no painel
  do site da Abyara depois da cópia não chega aqui.
- As fotos continuam no **R2** (bucket público de leitura); o Mongo só guarda a
  URL. Por isso a cópia não move arquivo nenhum.

## Mapa do projeto

Clean architecture. `src/domain` (modelos + interfaces de gateway) ← `src/infra`
(implementações, config, serviços) ← `src/presentation` (páginas e componentes).
`src/main/factories` monta as páginas. `src/app` é o App Router.

- `src/infra/config/tenant.ts` — **registry dos tenants**. Ponto de partida pra
  qualquer diferença entre marcas: branding, domínio, assistente padrão e o bloco
  `institutional` (páginas próprias + hero).
- `src/presentation/config/assistant.ts` — fonte única de nome + avatar do
  assistente, mais o guard `isAssistantKey()`.
- `src/main/factories/infra/gateways/makePropertyGateway.ts` — quem escolhe a fonte
  de imóveis. `laik` e `abyara` caem no mesmo `AbyaraPropertyGateway` (SDR).
- `src/app/api/chat/route.ts` — BFF do chat; escolhe o SDR pela URL.
- `src/infra/config/admins.ts` — whitelist de telefone que **vê** o link do Painel.
  Não é a trava: a escrita é protegida por `PAINEL_SENHA` no servidor.
- `src/lib/mongodb.ts` — client singleton (`global._mongoClientPromise`,
  `maxPoolSize: 5`). Não crie client novo.
- `src/lib/r2.ts` — R2/S3. `presignPutUrl()` para upload direto do browser (foge do
  limite de ~32MB de request do Cloud Run).

## Regras

- **Verifique no navegador, não no compilador.** `npm run build` passar não quer
  dizer que a tela funciona. Playwright está instalado; use pra medir de verdade.
- **Nunca commite segredo.** Envs de runtime moram no Cloud Run, não no repo.
- Não crie `_old` / `_v2` / `.bak`. Sem `console.log` e sem `catch` silencioso.
