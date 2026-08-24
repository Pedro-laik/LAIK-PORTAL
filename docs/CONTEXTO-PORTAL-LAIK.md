# Contexto — Portal Laik (white-label)

Documento pra quem (pessoa ou agente) chega neste repo sem histórico. O operacional
do dia a dia está em [`../AGENTS.md`](../AGENTS.md) — aqui fica o **porquê**, o que
foi decidido, o que mudou em relação ao original e o que está pendente.
Criado em **24/08/2026**.

---

## 1. O desenho, em uma frase

Este repo é uma **cópia genérica** do portal imobiliário da Abyara, remarcada como
**Laik**: mesma engenharia, mesma base de imóveis, marca e assistente próprias.

Não é um fork que vai divergir por conta própria — é o **produto** apresentado sem o
nome do cliente em cima. Serve pra mostrar/vender o portal como solução da Laik.

## 2. De onde ele veio

Origem: `c:\Users\pegom\OneDrive\Desktop\new-lya-portal` (GitLab
`PedroLaikNormal/lya-portal-teste`), o repo Next.js 16 que serve **dois** sites em
produção — Abyara Lançamentos (`abyara.com.br`, assistente Gaby) e Abyara Prontos
(`prontos.abyara.com.br`, assistente May). Lá o que troca entre os sites é a env
`NEXT_PUBLIC_TENANT`.

A cópia foi feita com `git archive HEAD` — **só arquivo rastreado**, o que garante
que nenhum `.env` local veio junto (o único env versionado é o `.env.example`).

## 3. As duas decisões de produto

Ambas foram escolha do Pedro, não default técnico:

**a) O catálogo é o da Abyara, via SDR de lançamentos.**
O portal Laik lê os mesmos empreendimentos que o `abyara.com.br`, pelo serviço
`sdr-laik` (`SDR_SEARCH_URL` + `SDR_SEARCH_API_KEY`). Por isso a home tem as 4 abas
de estágio de obra — Breve Lançamento / Lançamentos / Em obras / Prontos.

A alternativa avaliada era ler o catálogo Prontos direto do Mongo
(`catalogo_imoveis_prontos`, ~565 imóveis, abas Venda/Locação). Foi descartada: o
lado de lançamentos mostra mais do produto (tipologias, plantas, curadoria).

Consequência prática: **sem `SDR_SEARCH_URL`/`SDR_SEARCH_API_KEY` no runtime, o
gateway cai no `MockPropertyGateway`** e o site sobe com imóveis fake. Não é erro,
é o fail-open do `makePropertyGateway()`.

**b) Zero institucional de cliente.**
`/30-anos` e `/lojas` devolvem 404 no tenant laik, o `/sobre` tem texto próprio e o
hero perdeu a headline "Abyara: mais que imóveis". A Laik não tem 30 anos de
história imobiliária nem loja física — herdar isso seria publicar afirmação falsa.

## 4. A assistente: Laik

A assistente do portal chama **Laik**, o mesmo nome da marca — como Alexa na Amazon.
Chave `'laik'` em `AssistantKey`, avatar `/laik-avatar.svg`.

> Registro de um erro meu, pra não repetir: na primeira versão eu batizei a
> assistente de **"Lya"**, porque a plataforma já usava esse nome internamente
> (`LyaApiChatService`, `LyaChatPanel`, a rota `/lya`, o avatar `lya-avatar.svg`).
> Era leitura errada do pedido — "IA da Laik" significava **Laik**. Corrigido:
> identidade, avatar, rota (`/lya` → `/laik`), textos de SEO e o `/sobre`.
> Os nomes de arquivo/classe `Lya*` ficaram: são internos, herdados do repo de
> origem, e não aparecem em tela nenhuma.

**Por que a troca não exigiu mexer em backend nenhum:** o BFF `/api/chat` usa a chave
do assistente só pra escolher **qual SDR chamar** (`sdr-prontos` para `may`,
`sdr-laik` para o resto) e **não repassa o nome** pro upstream. A identidade — nome e
avatar — é 100% do frontend. A Laik conversa pelo mesmo `sdr-laik` que atende a Gaby.

## 5. O que mudou no código (e por quê)

O repo de origem tinha as diferenças entre marcas espalhadas como
`tenant === 'prontos' ? <prontos> : <abyara>`. O problema desse formato: **o "else"
é a Abyara**, então qualquer tenant novo herdava o institucional dela em silêncio.
As mudanças abaixo trocam esse padrão por declaração no registry.

| Onde | O que mudou |
|---|---|
| `domain/models/chat.ts` | `AssistantKey` ganhou `'laik'` |
| `presentation/config/assistant.ts` | identidade da Laik + guard `isAssistantKey()` |
| `app/api/chat/route.ts` | nome do assistente sai de `assistantIdentity()`, não de ternário |
| `infra/config/tenant.ts` | `DEFAULT_TENANT = 'laik'`; tenant `laik` real; novo bloco `institutional` nos 4 tenants |
| `main/factories/.../makePropertyGateway.ts` | `laik` usa o mesmo gateway do `abyara` |
| `pages/home/.../HeroSection.tsx` | imagem, headline e subheadline vêm do tenant |
| `components/Footer/Footer.tsx` | colunas por tenant; sem "30 anos"/"lojas" quando o tenant não tem |
| `components/Navbar/MobileMenu.tsx` | link "30 anos" gateado (apontava pra rota 404) |
| `pages/sobre/SobrePage.tsx` | corpo institucional virou campo (`bodyParagraphs`); `LAIK_CONTENT`; stats vazio esconde a seção |
| `app/30-anos`, `app/lojas` | `notFound()` quando o tenant não declara a página |
| `app/privacidade/page.tsx` | aviso da Abyara só pros tenants dela; laik recebe aviso "pendente" |
| `app/manifest.ts` | nome/descrição/cor vinham fixos "Abyara"; agora saem do branding |
| 4 componentes de chat | união inline `gaby \| may` trocada por `AssistantKey` |

Removidos: `cloudbuild.abyara.yaml`, `cloudbuild.prontos.yaml`,
`cloudbuild.ingest.yaml`, `Dockerfile.ingest`. Rodar qualquer um deles daqui
deployaria este código por cima da produção da Abyara.

Adicionado: `cloudbuild.laik.yaml`, `.gitattributes` (LF).

## 6. Infra

- **GCP** projeto `laik-staging` (nº 324285354612), região `southamerica-east1`.
- **Cloud Run** alvo: `lya-portal-laik`. 2 CPU, 1Gi, **min 0** / max 4, concorrência 60.
  `min-instances=0` de propósito: é staging/demo, não precisa instância parada.
- **Credenciais**: as mesmas do portal Prontos em produção, lidas do próprio Cloud
  Run (`gcloud run services describe lya-portal-prontos`). Não estão neste repo e
  **não devem entrar nele** — entram no serviço via `--update-env-vars`.
- **Mongo Atlas** — desde 24/08 o portal Laik lê **`laik_portal_site`**, no
  cluster da **Laik** (`laikbr.4a9t209`), e não mais o `ABY-SITE` do cluster da
  Abyara (`cluster0.tqpyumx`). É uma cópia do catálogo (2105 docs em 7 coleções),
  feita para servir de sandbox ao time externo. Ver seção 9.
- **Cloudflare R2** — bucket `abyara-site`, compartilhado.
- **GitHub** `Pedro-laik/LAIK-PORTAL`.

## 7. Pendências reais em 24/08/2026

**Deploy FEITO — está no ar**
`https://lya-portal-laik-6gzmgjrcta-rj.a.run.app` (build `ca05cab3`, `STATUS: SUCCESS`).
A assinatura no log é `source/*.tgz`, o que confirma o caminho `builds submit`.

**Envs aplicadas em 24/08 — catálogo e fotos REAIS no ar**
13 variáveis copiadas do `lya-portal-prontos` (revisão `00004-hql`). Medido depois:
`/busca` com 20 imagens vindas do R2 (`abyara/imoveis/<empreendimento>/...`), zero
do Unsplash, zero erro. Antes disso o site servia `MockPropertyGateway` — 25 fotos
de banco de imagem, que é o que parecia "imagem errada".

**O chat NÃO gera lead no Sigavi (proposital)**
`crmHandoff: false` no tenant laik. O SDR responde com catálogo real, mas o
`/api/chat` não repassa contato. Provado nos dois sentidos: com `laik` o
`authenticated/name/phone` do client não sobe; com `abyara` sobe igual a antes.

**Referência do que NÃO foi copiado pro serviço**
`PAINEL_SENHA` (escrita cross-tenant em `empreendimentos_site`), `SDR_PRONTOS_*`,
`KENLO_*` e `CRON_SECRET` — nenhum é usado pelo tenant laik.

**(histórico) Envs não aplicadas — o catálogo no ar era MOCK**
O serviço subiu com zero variáveis, então `makePropertyGateway()` cai no
`MockPropertyGateway`: os ~25 imóveis que aparecem são falsos. Copiar do
`lya-portal-prontos` (merge, nunca `--set-env-vars`) estes nomes: `SDR_SEARCH_URL`,
`SDR_SEARCH_API_KEY`, `MONGODB_URI`, `GOOGLE_MAPS_JS_KEY`, `GOOGLE_MAPS_SERVER_KEY`,
`WHATSAPP_360DIALOG_TOKEN`, `WHATSAPP_OTP_TEMPLATE`, `WHATSAPP_OTP_LANG`, `R2_*`.

⚠️ **NÃO copie `PAINEL_SENHA`.** A coleção `empreendimentos_site` **não é escopada
por tenant**: o route `/api/painel/empreendimentos-site` cria, edita e APAGA direto
na coleção de produção da Abyara, autenticado só por essa senha. Com ela no serviço
de demo, quem tiver a URL e a senha apaga empreendimento do site da Abyara. Sem ela,
os routes do painel devolvem 503 e o site público funciona inteiro. Pra ter painel
aqui, escopar `empreendimentos_site` por tenant primeiro.

**Google Maps quebrado na URL nova**
A key `a1f1da11-fe6e-4be5-aad0-f48e7da376e3` é restrita por referrer e a URL do
`lya-portal-laik` não está na lista — o mapa mostra o overlay "Ops! Algo deu errado"
do Google. A flag substitui a lista inteira (repetir todos os valores) e **só a conta
humana** consegue editar; a `eric-deployer` não tem permissão.

**Jurídico — bloqueio de lançamento público**
- `/privacidade` do laik é um aviso **provisório**. Falta razão social do
  controlador, CNPJ, canal do Encarregado (DPO) e base legal por tratamento.
- **CRECI ausente.** Quem anuncia intermediação imobiliária é obrigado a exibir o
  número no rodapé (Lei 6.530/78, art. 4º). `branding.creci` do laik está vazio.
- Enquanto os dois pontos acima não fecharem, este portal é **ambiente de
  demonstração**, não site aberto ao público em domínio próprio.

**Home nasce vazia de conteúdo curado**
Carrossel de destaques e banner usam chaves `*_laik`, que não existem no Mongo
ainda. Alguém precisa curar no `/painel`, ou copiar os docs da Abyara pras chaves
do laik (é aditivo e reversível, mas é escrita em banco compartilhado — combinar antes).

**Marca**
- `primaryColor: '#298EE6'` do laik veio do tenant `kenlo` legado e **nunca foi
  confirmado** com quem cuida da marca.
- Não há arquivo de logo: o `Logo.tsx` cai no wordmark textual "Laik".
- `phone` e `whatsapp` do laik estão vazios — o rodapé some com o que não existe.

**Herdado do original, ainda de pé**
- `next.config.ts` mantém redirects de rotas legadas do site antigo da Abyara. São
  inofensivos aqui (só disparam em paths que este portal não usa), mas são ruído.
- O painel (`/painel`) é o `AdminPanel` de empreendimentos, o mesmo do Abyara.
  A whitelist de telefone em `admins.ts` também veio junto — são números de
  gente da Abyara. Revisar antes de qualquer uso real.

## 8. Lições que valem repetir

- **Meça, não deduza.** A home é renderizada no cliente: `curl` devolve um shell de
  15KB sem `<h1>`, o que parece página quebrada. Só o Playwright mostrou o texto
  real ("O imóvel certo, com quem entende de imóvel."). Um `curl` teria gerado a
  conclusão errada.
- **Um 200 pode ser um 404.** `/30-anos` e `/lojas` renderizam "Página não
  encontrada" mas respondem HTTP 200, porque foram pré-renderizados no build. Pro
  usuário está certo; pra SEO é soft-404. Não estão no sitemap, então o impacto é
  baixo — mas o número no `curl` mentiu sobre o comportamento.
- **Cópia entre repos traz o fim de linha junto.** `git archive` extraído no Windows
  virou CRLF e o lint saltou de 501 pra 532 erros em arquivos intocados. O
  `.gitattributes` fecha isso.
- **O "else" de um ternário é uma decisão.** Todo `tenant === X ? a : b` neste
  código escondia "e todo o resto é Abyara". Foi a raiz de quase todo vazamento de
  marca que este trabalho teve que caçar.

---

## 9. O sandbox do time externo (24/08/2026)

O time do **wegile** (`harjit@wegile.com`, `deepak@wegile.com`) precisa mexer no
banco do portal sem poder quebrar produção.

**Por que não bastava dar acesso ao cluster da Laik:** ele É produção — hospeda
`laik_crm`, com leads e conversas reais (dado pessoal). Dar o cluster não isolaria
ninguém; só trocaria qual produção quebra, e entregaria PII a fornecedor externo.

**O desenho:**

```
cluster laikbr (Laik)
├── laik_crm            ← leads/PII        (wegile NÃO enxerga)
├── laik_prontos                            (wegile NÃO enxerga)
├── laik_sigavi_mirror                      (wegile NÃO enxerga)
└── laik_portal_site    ← a cópia, readWrite para o wegile
```

Copiado de `ABY-SITE` com `scripts/copiar-catalogo-para-laik.mjs --apply`:
bairros 57 · catalogo_imoveis_prontos 1304 · config 5 · conteudo 99 ·
empreendimentos_site 0 · imoveis 598 · plantas_tipologias 42 = **2105 docs**.
`sync_locks` ficou de fora de propósito (lock operacional).

**Passo manual que ainda vale, e é o que sustenta tudo:** no Atlas,
*Database Access → Add New Database User → Specific Privileges*, `readWrite`
apenas em `laik_portal_site`. Um usuário por pessoa, não compartilhado — assim dá
pra revogar um sem derrubar o resto. **Se sair `readWriteAnyDatabase`, a proteção
inteira cai.** E lembrar do *Network Access* (IP allowlist), senão conecta nada.

**Limite conhecido:** é um retrato, não um espelho. Não há sincronização — o que
mudar no painel do site da Abyara depois da cópia não chega aqui. Recopiar é rodar
o script de novo com `--force`.
