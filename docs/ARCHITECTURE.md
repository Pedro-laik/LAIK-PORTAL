# Kenlo Portal - Documentacao Tecnica

> Documento de arquitetura e referencia tecnica completa do Kenlo Portal.
> Versao: 1.0.0 | Ultima atualizacao: Março 2026

---

## Sumario

1. [Visao Geral do Projeto](#1-visao-geral-do-projeto)
2. [Estrutura de Diretorios](#2-estrutura-de-diretorios)
3. [Camada de Dominio (Domain Layer)](#3-camada-de-dominio-domain-layer)
4. [Camada de Infraestrutura (Infrastructure Layer)](#4-camada-de-infraestrutura-infrastructure-layer)
5. [API Routes (Backend)](#5-api-routes-backend)
6. [Servico Client-Side (Frontend API Client)](#6-servico-client-side-frontend-api-client)
7. [SEO Tecnico](#7-seo-tecnico)
8. [Manifest (PWA)](#8-manifest-pwa)
9. [Fluxo de Dados](#9-fluxo-de-dados)
10. [Como Ativar a Integracao](#10-como-ativar-a-integracao)
11. [Diagrama de Arquitetura](#11-diagrama-de-arquitetura)

---

## 1. Visao Geral do Projeto

### Nome
**Kenlo Portal** - Portal imobiliario para busca, visualizacao e contato sobre imoveis.

### Stack Tecnica

| Tecnologia | Versao | Proposito |
|---|---|---|
| **Next.js** | 16.1.6 | Framework fullstack (App Router, API Routes, SSR/SSG) |
| **React** | 18.3.1 | Biblioteca de UI |
| **TypeScript** | 5.7.3 | Tipagem estatica |
| **Tailwind CSS** | 4.0.3 | Framework CSS utility-first |
| **@kenlo/design-system** | 2.0.88 | Design system proprietario Kenlo |
| **@tanstack/react-query** | 5.66.0 | Gerenciamento de estado server-side / cache |
| **React Hook Form** | 7.54.2 | Gerenciamento de formularios |
| **Zod** | 3.24.1 | Validacao de schemas |
| **Axios** | 1.7.9 | Cliente HTTP |
| **@fluentui/react-icons** | 2.0.274 | Biblioteca de icones |
| **Vitest** | 3.0.5 | Framework de testes |
| **Biome** | 1.9.4 | Linter e formatter |
| **Husky** | 9.1.7 | Git hooks |
| **Node.js** | >= 22 | Runtime |

### Arquitetura: Clean Architecture

O projeto segue os principios de **Clean Architecture**, dividido em tres camadas com dependencias unidirecionais:

```
Domain (Modelos + Interfaces + Use Cases)
   ^
   |
Infrastructure (Gateways + Converters + Config)
   ^
   |
Presentation (Componentes + Pages + API Routes)
```

- **Domain**: Modelos puros, interfaces de gateway e use cases. Nao depende de nenhuma outra camada.
- **Infrastructure**: Implementacoes concretas dos gateways, conversores de dados e configuracoes.
- **Presentation**: Componentes React, paginas Next.js e API routes.

---

## 2. Estrutura de Diretorios

```
src/
├── app/                              # Next.js App Router
│   ├── layout.tsx                    # Layout raiz (fontes, metadata global, JSON-LD)
│   ├── robots.ts                     # Gerador de robots.txt
│   ├── sitemap.ts                    # Gerador de sitemap.xml
│   ├── manifest.ts                   # Web App Manifest (PWA)
│   ├── providers.tsx                 # Context providers (React Query, etc.)
│   ├── api/                          # API Routes (Backend BFF)
│   │   ├── health/route.ts           # GET /api/health — health check
│   │   ├── properties/route.ts       # GET /api/properties — busca de imoveis
│   │   ├── properties/[id]/route.ts  # GET /api/properties/:id — detalhe do imovel
│   │   ├── leads/route.ts            # POST /api/leads — envio de lead
│   │   ├── whatsapp/route.ts         # POST /api/whatsapp — lead + link WhatsApp
│   │   └── visits/route.ts           # POST /api/visits — agendamento de visita
│   ├── busca/                        # Pagina de busca de imoveis
│   ├── descobrir/                    # Pagina de descoberta
│   ├── favoritos/                    # Pagina de favoritos (privada)
│   ├── visitas/                      # Pagina de visitas (privada)
│   ├── lya/                          # Assistente virtual Lya
│   └── imovel/[id]/                  # Pagina dinamica de detalhe do imovel
│       ├── page.tsx                  # Server Component com generateMetadata + JSON-LD
│       └── ImovelContent.tsx         # Client Component com a UI do imovel
│
├── domain/                           # Camada de Dominio (regras de negocio)
│   ├── models/                       # Modelos/Interfaces de dados
│   │   ├── property.ts               # IProperty, IPropertyFilter, IPropertySearchParams
│   │   ├── lead.ts                   # ILead, ILeadSubmitParams, ILeadSubmitResult
│   │   ├── kenlo-property.ts         # IKenloProperty (schema da API Kenlo)
│   │   ├── agent.ts                  # IAgent (corretor)
│   │   └── visit.ts                  # IVisit, ITour, VisitStatus
│   ├── gateways/                     # Interfaces de gateway (contratos)
│   │   └── protocols/
│   │       ├── HttpClient.ts         # HttpClient, HttpRequest, HttpResponse
│   │       ├── PropertyGateway.ts    # PropertyGateway interface
│   │       ├── LeadGateway.ts        # LeadGateway interface
│   │       └── VisitGateway.ts       # VisitGateway interface
│   └── usecases/                     # Casos de uso
│       ├── lead/
│       │   └── submitLeadUsecase.ts  # Validacao e envio de lead
│       └── property/
│           └── searchPropertiesUsecase.ts  # Busca de imoveis
│
├── infra/                            # Camada de Infraestrutura
│   ├── config/
│   │   └── kenlo.ts                  # Configuracao centralizada (env vars)
│   ├── gateways/
│   │   ├── KenloPropertyGateway.ts   # Implementacao real (Kenlo Open API)
│   │   ├── KenloLeadsGateway.ts      # Implementacao real (Kenlo Leads API)
│   │   └── MockPropertyGateway.ts    # Implementacao mock (dados ficticios)
│   ├── converters/
│   │   └── KenloPropertyConverter.ts # Conversor IKenloProperty -> IProperty
│   ├── mocks/
│   │   └── properties.ts             # Dados mock de imoveis
│   └── services/
│       └── api.ts                    # Cliente API client-side (frontend)
│
└── presentation/                     # Camada de Apresentacao
    ├── components/
    │   ├── seo/
    │   │   └── JsonLd.tsx            # Componentes de dados estruturados
    │   └── ...                       # Outros componentes UI
    └── styles/
        └── globals.css               # Estilos globais
```

---

## 3. Camada de Dominio (Domain Layer)

A camada de dominio contem os modelos puros, interfaces de gateway e casos de uso. Ela **nao possui dependencias externas** e define os contratos que as demais camadas devem seguir.

### 3.1 Modelos

#### `IProperty` — Imovel

| Campo | Tipo | Descricao |
|---|---|---|
| `id` | `string` | Identificador unico do imovel |
| `code` | `string` | Codigo de referencia (ex: "AP0005") |
| `title` | `string` | Titulo descritivo do imovel |
| `location` | `string` | Localizacao formatada (bairro, cidade, UF) |
| `address` | `string` | Endereco completo com numero |
| `neighborhood` | `string` | Bairro |
| `city` | `string` | Cidade |
| `state` | `string` | UF (ex: "SP") |
| `image` | `string` | URL da imagem principal |
| `images` | `string[]` | URLs de todas as imagens |
| `area` | `number` | Area em m² |
| `bedrooms` | `number` | Numero de quartos |
| `bathrooms` | `number` | Numero de banheiros |
| `parking` | `number` | Numero de vagas de garagem |
| `salePrice` | `string` | Preco de venda formatado (ex: "R$ 850.000") |
| `rentPrice` | `string` | Preco de aluguel formatado |
| `badges` | `string[]` | Selos (ex: "Exclusivo", "Destaque") |
| `sold` | `boolean?` | Se o imovel foi vendido |
| `rented` | `boolean?` | Se o imovel foi alugado |
| `type` | `PropertyType` | Tipo: casa, apartamento, cobertura, terreno, comercial, rural |
| `purpose` | `PropertyPurpose[]` | Finalidades: comprar, alugar, temporada |
| `description` | `string` | Descricao completa do imovel |
| `floor` | `number?` | Andar |
| `yearBuilt` | `number?` | Ano de construcao |
| `condominiumFee` | `string?` | Valor do condominio formatado |
| `iptu` | `string?` | Valor do IPTU formatado |
| `amenities` | `string[]` | Lista de comodidades/features |
| `agentId` | `string` | ID do corretor responsavel |
| `createdAt` | `string` | Data de criacao (ISO 8601) |
| `latitude` | `number?` | Latitude para geolocalizacao |
| `longitude` | `number?` | Longitude para geolocalizacao |
| `suites` | `number?` | Numero de suites |
| `kenloId` | `string?` | ID original na plataforma Kenlo |
| `registrationNumber` | `string?` | Numero de registro |
| `brokerName` | `string?` | Nome do corretor captador |
| `brokerPhone` | `string?` | Telefone do corretor |
| `brokerEmail` | `string?` | Email do corretor |
| `updatedAt` | `string?` | Data de atualizacao |

**Tipos auxiliares:**

```typescript
type PropertyPurpose = 'comprar' | 'alugar' | 'temporada'

type PropertyType = 'casa' | 'apartamento' | 'cobertura' | 'terreno' | 'comercial' | 'rural'
```

#### `IPropertyFilter` — Filtros de Busca

| Campo | Tipo | Descricao |
|---|---|---|
| `purpose` | `PropertyPurpose?` | Filtrar por finalidade |
| `type` | `PropertyType[]?` | Filtrar por tipos |
| `minPrice` | `number?` | Preco minimo |
| `maxPrice` | `number?` | Preco maximo |
| `minArea` | `number?` | Area minima (m²) |
| `maxArea` | `number?` | Area maxima (m²) |
| `bedrooms` | `number?` | Minimo de quartos |
| `bathrooms` | `number?` | Minimo de banheiros |
| `parking` | `number?` | Minimo de vagas |
| `city` | `string?` | Cidade |
| `neighborhood` | `string?` | Bairro |
| `amenities` | `string[]?` | Comodidades obrigatorias |
| `query` | `string?` | Busca textual livre |

#### `IPropertySearchParams` — Parametros de Busca Completos

| Campo | Tipo | Descricao |
|---|---|---|
| `filters` | `IPropertyFilter` | Filtros de busca |
| `page` | `number` | Numero da pagina (começa em 1) |
| `perPage` | `number` | Itens por pagina (max 50) |
| `sortBy` | `string?` | Ordenacao: relevance, price_asc, price_desc, newest |

#### `IPropertySearchResult` — Resultado da Busca

| Campo | Tipo | Descricao |
|---|---|---|
| `properties` | `IProperty[]` | Lista de imoveis encontrados |
| `total` | `number` | Total de resultados |
| `page` | `number` | Pagina atual |
| `totalPages` | `number` | Total de paginas |

#### `ILead` — Lead (Contato)

| Campo | Tipo | Descricao |
|---|---|---|
| `id` | `string?` | ID do lead |
| `name` | `string` | Nome do cliente |
| `phone` | `string` | Telefone |
| `email` | `string?` | Email |
| `propertyCode` | `string` | Codigo do imovel de interesse |
| `message` | `string?` | Mensagem do cliente |
| `source` | `string` | Origem (portal-kenlo, whatsapp, agendamento) |
| `agencyId` | `string` | ID da imobiliaria |
| `createdAt` | `string?` | Data de criacao |

#### `IAgent` — Corretor

| Campo | Tipo | Descricao |
|---|---|---|
| `id` | `string` | Identificador unico |
| `name` | `string` | Nome completo |
| `photo` | `string` | URL da foto |
| `phone` | `string` | Telefone |
| `whatsapp` | `string` | Numero WhatsApp |
| `email` | `string` | Email |
| `creci` | `string` | Registro CRECI |

#### `IVisit` — Visita

| Campo | Tipo | Descricao |
|---|---|---|
| `id` | `string` | Identificador unico |
| `property` | `IProperty` | Imovel da visita |
| `agent` | `IAgent` | Corretor responsavel |
| `date` | `string` | Data (YYYY-MM-DD) |
| `time` | `string` | Horario (HH:MM) |
| `status` | `VisitStatus` | Status: agendada, confirmada, realizada, cancelada |
| `notes` | `string?` | Observacoes |
| `tourId` | `string?` | ID do tour (agrupamento de visitas) |
| `createdAt` | `string` | Data de criacao |

#### `ITour` — Tour (Agrupamento de Visitas)

| Campo | Tipo | Descricao |
|---|---|---|
| `id` | `string` | Identificador unico |
| `name` | `string` | Nome do tour |
| `date` | `string` | Data |
| `time` | `string` | Horario |
| `visitIds` | `string[]` | IDs das visitas incluidas |

#### `IKenloProperty` — Schema da API Kenlo Open API

Mapeamento exato da resposta `GET /v1/properties`. Estrutura hierarquica:

```
IKenloPropertyResponse
├── provider: IKenloProvider (dados da imobiliaria)
└── properties: IKenloProperty[]
    ├── id, propertyCode, registrationNumber, title, purpose
    ├── media: IKenloMedia
    │   ├── image: { caption, isPrimary, url }[]
    │   ├── video: { name, url }[]
    │   └── imageCondo: { caption, url }[]
    ├── details: IKenloPropertyDetails
    │   ├── usageType, propertyType, description
    │   ├── bedrooms, bathrooms, floors, buildings, suites
    │   ├── highlightLevel
    │   ├── area: { unit, valueTotal, valueUsable }
    │   ├── garage: { type, value }
    │   ├── pricing: IKenloPricing
    │   │   ├── rentPrice, salePrice, condoPrice: { value, currency }
    │   │   ├── iptuNotPaid
    │   │   └── iptuList: { installmentAmount, installmentQuantity }[]
    │   ├── features: string[]
    │   ├── location: IKenloLocation
    │   │   ├── type, country, state, city, zone, neighborhood
    │   │   └── fullLocation: { address, streetNumber, complement, postalCode, latitude, longitude }
    │   └── createAt, updateAt
    ├── brokersCaptured: { name, email, phone }
    └── owner: { identification, name, email, phone }[]
```

### 3.2 Gateways (Interfaces)

#### `PropertyGateway`

```typescript
interface PropertyGateway {
  searchProperties(params: IPropertySearchParams): Promise<IPropertySearchResult>
  getPropertyById(id: string): Promise<IProperty | null>
}
```

#### `LeadGateway`

```typescript
interface LeadGateway {
  submitLead(params: ILeadSubmitParams): Promise<ILeadSubmitResult>
}
```

#### `VisitGateway`

```typescript
interface VisitGateway {
  scheduleVisit(params: {
    propertyCode: string
    name: string
    phone: string
    email?: string
    date: string
    time: string
  }): Promise<{ success: boolean; visitId?: string }>
  cancelVisit(visitId: string): Promise<{ success: boolean }>
  listVisits(): Promise<IVisit[]>
}
```

#### `HttpClient`

```typescript
type HttpMethod = 'post' | 'get' | 'put' | 'delete'

enum HttpStatusCode {
  unknown = -1, ok = 200, created = 201, noContent = 204,
  badRequest = 400, unauthorized = 401, forbidden = 403,
  notFound = 404, unprocessableEntity = 422, serverError = 500,
}

interface HttpClient {
  request: <Body, Response>(data: HttpRequest<Body>) => Promise<HttpResponse<Response>>
}
```

### 3.3 Use Cases

#### `SearchPropertiesUsecase`

Delega a busca ao gateway injetado. Padrao funcional com setup factory:

```typescript
const setupSearchPropertiesUsecase: Setup = (gateway) => async (input) => {
  return gateway.searchProperties(input)
}
```

#### `SubmitLeadUsecase`

Valida campos obrigatorios (name, phone, propertyCode) antes de delegar ao gateway:

```typescript
const setupSubmitLeadUsecase: Setup = (gateway) => async (input) => {
  if (!input.name?.trim()) throw new Error('Nome e obrigatorio')
  if (!input.phone?.trim()) throw new Error('Telefone e obrigatorio')
  if (!input.propertyCode?.trim()) throw new Error('Codigo do imovel e obrigatorio')
  return gateway.submitLead({ ...input, source: input.source || 'portal-kenlo' })
}
```

---

## 4. Camada de Infraestrutura (Infrastructure Layer)

### 4.1 Integracao Kenlo Open API (Imoveis)

A classe `KenloPropertyGateway` implementa a comunicacao com a **Kenlo Open API** para busca de imoveis.

#### Endpoint: Listar Imoveis

```
GET {KENLO_OPEN_API_URL}/v1/properties
```

**Headers de autenticacao:**

| Header | Valor | Descricao |
|---|---|---|
| `x-api-key` | `{KENLO_API_KEY}` | Chave de API fornecida pela Kenlo |
| `x-channel-integration-id` | `{KENLO_CHANNEL_INTEGRATION_ID}` | ID do canal de integracao |
| `Content-Type` | `application/json` | Tipo de conteudo |

**Query Parameters suportados:**

| Parametro | Tipo | Descricao |
|---|---|---|
| `agencyID` | `string` | ID da imobiliaria (obrigatorio) |
| `numberPage` | `number` | Numero da pagina |
| `numberLines` | `number` | Itens por pagina |
| `city` | `string` | Filtrar por cidade |
| `neighborhood` | `string` | Filtrar por bairro |
| `finalityType` | `string` | "venda" ou "aluguel" |
| `salesStart` | `number` | Preco minimo de venda |
| `salesEnd` | `number` | Preco maximo de venda |
| `rentalStart` | `number` | Preco minimo de aluguel |
| `rentalEnd` | `number` | Preco maximo de aluguel |

**Filtros aplicados localmente** (pos-processamento, pois a API Kenlo nao suporta nativamente):
- `type` (tipo do imovel)
- `bedrooms` (minimo de quartos)
- `bathrooms` (minimo de banheiros)
- `parking` (minimo de vagas)
- `minArea` / `maxArea` (faixa de area)
- `amenities` (comodidades)
- `query` (busca textual em titulo, endereco, bairro, cidade, codigo)

**Cache:** As respostas sao cacheadas por 5 minutos no Next.js (`next: { revalidate: 300 }`).

**Rate Limiting:** A API Kenlo retorna `429 Too Many Requests` com campo `retryAfter` indicando segundos para aguardar.

#### Endpoint: Detalhe do Imovel

```
GET {KENLO_OPEN_API_URL}/v1/properties/{id_kenlo}
```

Retorna os detalhes completos de um unico imovel. Mesmos headers de autenticacao.

**Respostas:**
- `200`: Imovel encontrado (retorna `IKenloPropertyResponse`)
- `404`: Imovel nao encontrado (retorna `null`)

#### KenloPropertyConverter

O conversor `KenloPropertyConverter` centraliza o mapeamento entre o schema da API Kenlo (`IKenloProperty`) e o modelo interno (`IProperty`). Principais transformacoes:

| Campo Kenlo | Campo Interno | Logica |
|---|---|---|
| `id` | `id` | Direto |
| `propertyCode` | `code` | Direto |
| `title` | `title` | Usa title da API ou constroi "Tipo em Bairro em Cidade" |
| `details.location` | `location` | Formata "bairro, cidade, UF" |
| `details.location.fullLocation` | `address` | Concatena endereco + numero |
| `details.area.valueUsable` | `area` | Prioriza area util; fallback area total |
| `details.pricing.salePrice.value` | `salePrice` | Formata para "R$ X.XXX" |
| `details.pricing.rentPrice.value` | `rentPrice` | Formata para "R$ X.XXX" |
| `details.propertyType` | `type` | Mapeia para enum PropertyType (ver tabela abaixo) |
| `purpose` | `purpose` | Mapeia venda/aluguel/temporada |
| `media.image` | `images` | Ordena com imagem primaria primeiro |
| `details.highlightLevel` | `badges` | Exclusivo, Destaque |
| `details.features` | `amenities` | Direto |
| `brokersCaptured` | `brokerName/Phone/Email` | Dados do corretor captador |

**Mapeamento de tipos de imovel:**

| Kenlo (`propertyType`) | Interno (`PropertyType`) |
|---|---|
| casa, sobrado | casa |
| apartamento, flat, studio, kitnet | apartamento |
| cobertura, penthouse | cobertura |
| terreno, lote | terreno |
| comercial, sala, loja, galpao | comercial |
| rural, chacara, fazenda, sitio | rural |

### 4.2 Integracao Kenlo Leads API (CRM)

A classe `KenloLeadsGateway` implementa o envio de leads para o CRM Kenlo via API ingaia.

#### Endpoint: Enviar Lead

```
POST http://leads.ingaia.com.br/leads/integration
```

**Headers:**

| Header | Valor |
|---|---|
| `Content-Type` | `application/json` |
| `Authorization` | `Basic {KENLO_LEADS_TOKEN}` |

**Body (JSON):**

| Campo | Tipo | Obrigatorio | Descricao |
|---|---|---|---|
| `name` | `string` | Sim | Nome completo do cliente |
| `email` | `string` | Sim | Email do cliente |
| `phone` | `string` | Nao | Telefone no formato `(00) 0000-00000` |
| `reference` | `string` | Nao | Codigo do imovel de interesse |
| `registerDate` | `string` | Nao | Data de registro (ISO 8601 com timezone) |
| `purpose` | `string` | Nao | `"sale"` ou `"rent"` |
| `message` | `string` | Nao | Mensagem/observacao do cliente |

**Formatacao de telefone:** O gateway formata automaticamente o telefone para o padrao esperado:
- 11 digitos: `(XX) XXXXX-XXXX`
- 10 digitos: `(XX) XXXX-XXXX`

**Respostas:**

| Status | Descricao |
|---|---|
| `200` | Lead enviado com sucesso |
| `400` | Campos obrigatorios ausentes (name ou email) |
| `401` | Token de autenticacao invalido |
| `500` | Erro interno do servidor |

**Formato de erro (400):**

```json
{
  "message": null,
  "errors": [
    { "message": "Informe o parametro name", "code": "nameIsUndefined" },
    { "message": "Informe o parametro email", "code": "emailIsUndefined" }
  ]
}
```

### 4.3 MockPropertyGateway

Quando as credenciais da API Kenlo **nao estao configuradas** (`KENLO_API_KEY` vazio), o sistema automaticamente utiliza o `MockPropertyGateway` que:

- Retorna dados ficticios do arquivo `src/infra/mocks/properties.ts`
- Simula latencia de 300ms
- Implementa todos os filtros (purpose, type, city, neighborhood, bedrooms, bathrooms, parking, area, price, amenities, query)
- Implementa ordenacao (price_asc, price_desc, newest)
- Implementa paginacao
- Exclui imoveis marcados como vendidos (`sold: true`) da busca

### 4.4 Configuracao (Variaveis de Ambiente)

Todas as variaveis de ambiente sao centralizadas em `src/infra/config/kenlo.ts`.

| Variavel | Obrigatoria | Padrao | Descricao |
|---|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Nao | `https://www.kenlo.com.br` | URL publica do portal |
| `NEXT_PUBLIC_LEAD_SOURCE` | Nao | `portal-kenlo` | Identificador de origem dos leads |
| `KENLO_OPEN_API_URL` | Nao | `https://kenlo-open-api-stg.kenlo.io` | URL base da API de imoveis |
| `KENLO_API_KEY` | **Sim** | (vazio) | Chave de API da Kenlo Open API |
| `KENLO_CHANNEL_INTEGRATION_ID` | **Sim** | `0` | ID do canal de integracao |
| `KENLO_AGENCY_ID` | **Sim** | (vazio) | ID da imobiliaria na Kenlo |
| `KENLO_LEADS_API_URL` | Nao | `http://leads.ingaia.com.br` | URL base da API de leads |
| `KENLO_LEADS_TOKEN` | **Sim** | (vazio) | Token Basic Auth para API de leads |
| `KENLO_COMPLEMENTS_API_URL` | Nao | `https://imob-leads-complements-api-stg.kenlo.io` | URL da API de complementos |

**Comportamento de fallback:**
- Se `KENLO_API_KEY` estiver vazio, a busca de imoveis usa **dados mock** automaticamente.
- Se `KENLO_LEADS_TOKEN` estiver vazio, o envio de leads falhara com erro de autenticacao.

**Validacao em runtime:**
A funcao `validateKenloConfig()` retorna quais variaveis estao ausentes:

```typescript
const config = validateKenloConfig()
// { valid: false, missing: ['KENLO_API_KEY', 'KENLO_LEADS_TOKEN'] }
```

---

## 5. API Routes (Backend)

As API routes funcionam como um **BFF (Backend for Frontend)**, protegendo tokens e chaves de API. O frontend nunca se comunica diretamente com as APIs externas.

### 5.1 GET /api/health

**Descricao:** Health check que verifica o status de configuracao das integracoes.

**Parametros:** Nenhum

**Resposta (200):**

```json
{
  "status": "ok",
  "timestamp": "2026-03-16T12:00:00.000Z",
  "version": "1.0.0",
  "integrations": {
    "kenloProperties": "configured",
    "kenloLeads": "not_configured"
  },
  "warnings": "Missing env vars: KENLO_LEADS_TOKEN"
}
```

### 5.2 GET /api/properties

**Descricao:** Busca de imoveis com filtros, paginacao e ordenacao.

**Query Parameters:**

| Parametro | Tipo | Padrao | Descricao |
|---|---|---|---|
| `purpose` | `string` | — | comprar, alugar, temporada |
| `type` | `string` | — | Tipos separados por virgula |
| `city` | `string` | — | Nome da cidade |
| `neighborhood` | `string` | — | Nome do bairro |
| `minPrice` | `number` | — | Preco minimo |
| `maxPrice` | `number` | — | Preco maximo |
| `minArea` | `number` | — | Area minima (m²) |
| `maxArea` | `number` | — | Area maxima (m²) |
| `bedrooms` | `number` | — | Minimo de quartos |
| `bathrooms` | `number` | — | Minimo de banheiros |
| `parking` | `number` | — | Minimo de vagas |
| `amenities` | `string` | — | Comodidades separadas por virgula |
| `query` | `string` | — | Busca textual livre |
| `page` | `number` | `1` | Pagina |
| `perPage` | `number` | `20` | Itens por pagina (max 50) |
| `sortBy` | `string` | `relevance` | relevance, price_asc, price_desc, newest |

**Resposta (200):**

```json
{
  "properties": [ /* IProperty[] */ ],
  "total": 45,
  "page": 1,
  "totalPages": 3
}
```

**Headers de cache:** `Cache-Control: public, s-maxage=300, stale-while-revalidate=600`

**Comportamento:** Usa `KenloPropertyGateway` se `KENLO_API_KEY` estiver configurado; caso contrario, usa `MockPropertyGateway`.

### 5.3 GET /api/properties/:id

**Descricao:** Retorna os detalhes completos de um imovel especifico.

**Parametros de rota:**

| Parametro | Tipo | Descricao |
|---|---|---|
| `id` | `string` | ID do imovel (ID Kenlo ou ID mock) |

**Respostas:**

| Status | Body | Descricao |
|---|---|---|
| `200` | `IProperty` | Imovel encontrado |
| `400` | `{ error: "ID do imovel e obrigatorio" }` | ID ausente |
| `404` | `{ error: "Imovel nao encontrado" }` | Imovel inexistente |
| `500` | `{ error: "Erro interno ao buscar imovel" }` | Erro do servidor |

**Headers de cache:** `Cache-Control: public, s-maxage=300, stale-while-revalidate=600`

### 5.4 POST /api/leads

**Descricao:** Recebe um lead do frontend e envia para o CRM Kenlo. Os tokens nunca sao expostos ao frontend.

**Body (JSON):**

| Campo | Tipo | Obrigatorio | Descricao |
|---|---|---|---|
| `name` | `string` | **Sim** | Nome do cliente |
| `email` | `string` | **Sim** | Email do cliente (validado com regex) |
| `phone` | `string` | Nao | Telefone |
| `propertyCode` | `string` | Nao | Codigo do imovel (mapeado para `reference`) |
| `purpose` | `string` | Nao | `"sale"` ou `"rent"` |
| `message` | `string` | Nao | Mensagem personalizada |
| `source` | `string` | Nao | Origem do lead (padrao: `"portal-kenlo"`) |

**Respostas:**

| Status | Body | Descricao |
|---|---|---|
| `200` | `{ success: true }` | Lead enviado com sucesso |
| `400` | `{ error: "Campos obrigatorios ausentes", details: [...] }` | Validacao falhou |
| `400` | `{ error: "Email invalido" }` | Email com formato invalido |
| `500` | `{ error: "Erro de configuracao do sistema..." }` | Token Kenlo invalido (401 da API externa) |
| `500` | `{ error: "Erro interno do servidor" }` | Erro inesperado |

**Mensagem automatica:** Se `message` nao for fornecida, o sistema constroi automaticamente:
- Com propertyCode: `"Ola, tenho interesse no imovel AP0005. Aguardo o contato. Obrigado. [Origem: Portal Kenlo]"`
- Sem propertyCode: `"Ola, tenho interesse em saber mais sobre os imoveis disponiveis. Aguardo o contato. Obrigado. [Origem: Portal Kenlo]"`

### 5.5 POST /api/whatsapp

**Descricao:** Registra o lead no CRM **e** retorna o link de WhatsApp do corretor. Dupla acao: salva no CRM + gera link `wa.me`.

**Body (JSON):**

| Campo | Tipo | Obrigatorio | Descricao |
|---|---|---|---|
| `name` | `string` | **Sim** | Nome do cliente |
| `email` | `string` | Nao | Email (necessario para registrar lead no CRM) |
| `phone` | `string` | Nao | Telefone do cliente |
| `propertyCode` | `string` | Nao | Codigo do imovel |
| `brokerPhone` | `string` | **Sim** | Numero do corretor (com ou sem DDI) |
| `purpose` | `string` | Nao | `"sale"` ou `"rent"` |

**Resposta (200):**

```json
{
  "success": true,
  "whatsappUrl": "https://wa.me/5511999998888?text=Ol%C3%A1%21%20...",
  "leadSent": true
}
```

**Comportamento:**
- O link WhatsApp e **sempre** gerado, mesmo se o registro do lead falhar.
- O campo `leadSent` indica se o lead foi registrado no CRM com sucesso.
- O numero do corretor recebe o DDI `55` automaticamente se nao tiver.
- A mensagem enviada ao CRM inclui sufixo `[Via WhatsApp]`.

### 5.6 POST /api/visits

**Descricao:** Agenda uma visita registrando um lead no CRM com mensagem contendo data e horario desejados.

**Body (JSON):**

| Campo | Tipo | Obrigatorio | Descricao |
|---|---|---|---|
| `name` | `string` | **Sim** | Nome do cliente |
| `email` | `string` | **Sim** | Email do cliente |
| `phone` | `string` | **Sim** | Telefone do cliente |
| `propertyCode` | `string` | **Sim** | Codigo do imovel |
| `date` | `string` | **Sim** | Data no formato `YYYY-MM-DD` |
| `time` | `string` | **Sim** | Horario no formato `HH:MM` |
| `purpose` | `string` | Nao | `"sale"` ou `"rent"` |
| `message` | `string` | Nao | Observacao adicional |

**Resposta (200):**

```json
{
  "success": true,
  "visit": {
    "propertyCode": "AP0005",
    "date": "2026-03-20",
    "time": "14:00",
    "name": "Joao da Silva",
    "status": "agendada"
  }
}
```

**Mensagem enviada ao CRM:**

```
Agendamento de visita — Imovel AP0005
Data: segunda-feira, 20 de marco de 2026 as 14:00
Nome: Joao da Silva
Telefone: (11) 99999-8888
Observacao: Prefiro periodo da tarde
[Origem: Portal Kenlo - Agendamento de Visita]
```

---

## 6. Servico Client-Side (Frontend API Client)

O arquivo `src/infra/services/api.ts` e o unico ponto de contato do frontend com o backend. **O frontend nunca fala diretamente com APIs externas** — tudo passa pelas API routes que protegem tokens e credenciais.

### Funcoes Disponiveis

#### Imoveis

```typescript
// Buscar imoveis com filtros
fetchProperties(filters: IPropertyFilter & {
  page?: number
  perPage?: number
  sortBy?: string
}): Promise<IPropertySearchResult>

// Buscar imovel por ID
fetchPropertyById(id: string): Promise<IProperty>
```

#### Leads

```typescript
// Enviar lead de contato
submitLead(params: {
  name: string          // obrigatorio
  email: string         // obrigatorio
  phone?: string
  propertyCode?: string
  purpose?: 'sale' | 'rent'
  message?: string
  source?: string
}): Promise<SubmitLeadResult>
```

#### WhatsApp

```typescript
// Gerar link WhatsApp + registrar lead
openWhatsApp(params: {
  name: string          // obrigatorio
  email?: string
  phone?: string
  propertyCode?: string
  brokerPhone: string   // obrigatorio
  purpose?: 'sale' | 'rent'
}): Promise<OpenWhatsAppResult>
```

#### Visitas

```typescript
// Agendar visita
scheduleVisit(params: {
  name: string          // obrigatorio
  email: string         // obrigatorio
  phone: string         // obrigatorio
  propertyCode: string  // obrigatorio
  date: string          // YYYY-MM-DD, obrigatorio
  time: string          // HH:MM, obrigatorio
  purpose?: 'sale' | 'rent'
  message?: string
}): Promise<ScheduleVisitResult>
```

#### Health

```typescript
// Verificar status das integracoes
checkHealth(): Promise<{ status: string; integrations: Record<string, string> }>
```

### Padrao de Base URL

Todas as chamadas usam `const API_BASE = '/api'`, ou seja, caminhos relativos ao proprio dominio do portal. Nao ha URLs absolutas de APIs externas no frontend.

---

## 7. SEO Tecnico

### 7.1 Metadata

#### Metadata Global (Root Layout)

Configurado em `src/app/layout.tsx`:

```typescript
metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://www.kenlo.com.br'),
  title: {
    default: 'Kenlo - Imoveis para Comprar e Alugar | Portal Imobiliario',
    template: '%s | Kenlo',
  },
  description: 'Encontre o imovel ideal para comprar ou alugar em Sao Paulo e regiao...',
  keywords: ['imoveis', 'comprar imovel', 'alugar imovel', ...],
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    siteName: 'Kenlo',
  },
  twitter: { card: 'summary_large_image' },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  category: 'real estate',
}
```

#### Metadata Dinamico (Pagina de Imovel)

A funcao `generateMetadata` em `src/app/imovel/[id]/page.tsx` gera metadata especifico para cada imovel:

- **Titulo SEO:** `{titulo} - {quartos} quartos, {area}m² | {bairro}`
- **Descricao SEO:** Inclui localizacao, quartos, banheiros, area, vagas e precos
- **Canonical URL:** `{baseUrl}/imovel/{id}`
- **OpenGraph:** type `article`, ate 4 imagens, locale `pt_BR`
- **Twitter Card:** `summary_large_image`
- **Imovel nao encontrado:** `robots: { index: false }` (noindex)

#### Paginas Privadas

Paginas como favoritos, descartados e visitas devem ter `noindex` para evitar indexacao de conteudo personalizado.

### 7.2 robots.txt

Gerado dinamicamente por `src/app/robots.ts`:

| User-Agent | Allow | Disallow |
|---|---|---|
| `*` (todos) | `/` | `/api/`, `/unauthorized/`, `/estudo/`, `/_next/` |
| `Googlebot` | `/` | `/api/`, `/unauthorized/`, `/estudo/` |
| `Googlebot-Image` | `/` | — |
| `Bingbot` | `/` | `/api/`, `/unauthorized/`, `/estudo/` |
| `facebookexternalhit` | `/` | — |
| `meta-externalagent` | `/` | — |
| `GPTBot` | `/` | `/api/` |
| `ChatGPT-User` | `/` | — |
| `Applebot` | `/` | — |

Inclui referencia ao sitemap: `{baseUrl}/sitemap.xml`

### 7.3 sitemap.xml

Gerado dinamicamente por `src/app/sitemap.ts`:

**Paginas estaticas:**

| URL | Prioridade | Frequencia |
|---|---|---|
| `/` | 1.0 | daily |
| `/busca` | 0.9 | daily |
| `/descobrir` | 0.8 | daily |
| `/favoritos` | 0.5 | weekly |
| `/visitas` | 0.5 | weekly |
| `/lya` | 0.6 | monthly |

**Paginas dinamicas:** Cada imovel do catalogo gera uma entrada `/imovel/{id}` com prioridade 0.8 e frequencia weekly.

### 7.4 JSON-LD (Dados Estruturados)

Cinco componentes de dados estruturados em `src/presentation/components/seo/JsonLd.tsx`:

#### OrganizationJsonLd

Inserido no layout raiz. Schema `RealEstateAgent`:

```json
{
  "@context": "https://schema.org",
  "@type": "RealEstateAgent",
  "name": "Kenlo",
  "url": "https://www.kenlo.com.br",
  "logo": "https://www.kenlo.com.br/logo.png",
  "address": { "addressLocality": "Sao Paulo", "addressRegion": "SP", "addressCountry": "BR" },
  "geo": { "latitude": "-23.5505", "longitude": "-46.6333" },
  "openingHoursSpecification": { "dayOfWeek": ["Monday",...,"Friday"], "opens": "09:00", "closes": "18:00" }
}
```

#### PropertyJsonLd

Inserido na pagina de cada imovel. Schema `RealEstateListing`:

- Inclui `Offer` com preco em BRL para venda e/ou aluguel
- `additionalProperty` com quartos, banheiros, area (m²) e vagas como `PropertyValue`
- Coordenadas geograficas quando disponiveis
- Imagens do imovel

#### BreadcrumbJsonLd

Breadcrumb hierarquico na pagina do imovel:
`Inicio > Imoveis > {Tipo} > {Cidade} > {Titulo}`

#### SearchResultsJsonLd

Schema `WebSite` com `SearchAction` para sitelinks do Google:

```json
{
  "@type": "WebSite",
  "potentialAction": {
    "@type": "SearchAction",
    "target": { "urlTemplate": "{baseUrl}/busca?q={search_term_string}" },
    "query-input": "required name=search_term_string"
  }
}
```

#### FAQJsonLd

Schema `FAQPage` reutilizavel para paginas com perguntas frequentes.

### 7.5 Otimizacao de Fontes

Tres fontes carregadas via `next/font/google`:

| Fonte | Pesos | Preload | Uso |
|---|---|---|---|
| **Manrope** | 400, 500, 600, 700, 800 | Sim | Fonte principal (body) |
| **Kodchasan** | 400, 500, 600, 700 | Nao | Fonte secundaria |
| **Krona One** | 400 | Nao | Fonte de destaque |

Beneficios:
- `font-display: swap` — texto visivel imediatamente, troca de fonte sem bloqueio
- Self-hosted — nao depende de CDN externo em runtime
- Zero CLS — CSS Variables (`--font-manrope`, `--font-kodchasan`, `--font-krona-one`) aplicadas na tag `<html>`
- Apenas Manrope tem `preload: true` (fonte principal, critica para LCP)

### 7.6 Otimizacao de Imagens

Configurado em `next.config.ts`:

```typescript
images: {
  formats: ['image/avif', 'image/webp'],        // AVIF primeiro (melhor compressao)
  deviceSizes: [640, 750, 828, 1080, 1200, 1920],
  imageSizes: [16, 32, 48, 64, 96, 128, 256],
  minimumCacheTTL: 60 * 60 * 24 * 30,           // 30 dias de cache
}
```

**Dominios permitidos para imagens remotas:**
- `images.unsplash.com`
- `upload.wikimedia.org`

**DNS Prefetch/Preconnect:**
```html
<link rel="dns-prefetch" href="//images.unsplash.com" />
<link rel="preconnect" href="https://images.unsplash.com" crossorigin="anonymous" />
```

### 7.7 Headers de Performance e Seguranca

#### Headers de Seguranca (todas as rotas)

| Header | Valor |
|---|---|
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` |
| `X-XSS-Protection` | `1; mode=block` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(self)` |

#### Estrategias de Cache

| Recurso | Cache-Control |
|---|---|
| Assets estaticos (`/_next/static/*`) | `public, max-age=31536000, immutable` (1 ano) |
| Imagens otimizadas (`/_next/image*`) | `public, max-age=2592000, stale-while-revalidate=86400` (30 dias + 1 dia stale) |
| Paginas HTML (`/:path*`) | `public, max-age=0, s-maxage=300, stale-while-revalidate=600` (5 min CDN + 10 min stale) |
| API de imoveis | `public, s-maxage=300, stale-while-revalidate=600` (5 min) |

#### Redirects

- Trailing slash removido: `/:path+/` -> `/:path+` (redirect 301 permanente)

### 7.8 Core Web Vitals - Metas

| Metrica | Meta | Descricao |
|---|---|---|
| **LCP** (Largest Contentful Paint) | <= 2.5s | Imagens AVIF/WebP, fontes preloaded, cache agressivo |
| **INP** (Interaction to Next Paint) | <= 200ms | React 18, otimizacao de pacotes (@fluentui/react-icons) |
| **CLS** (Cumulative Layout Shift) | <= 0.1 | CSS Variables para fontes, dimensoes de imagem explicitas |

---

## 8. Manifest (PWA)

Web App Manifest configurado em `src/app/manifest.ts`:

```json
{
  "name": "Kenlo - Portal de Imoveis",
  "short_name": "Kenlo",
  "description": "Encontre o imovel ideal para comprar ou alugar...",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#ffffff",
  "theme_color": "#298ee6",
  "orientation": "portrait-primary",
  "icons": [
    { "src": "/icon-192x192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icon-512x512.png", "sizes": "512x512", "type": "image/png" },
    { "src": "/icon-512x512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ],
  "categories": ["business", "lifestyle"],
  "lang": "pt-BR"
}
```

---

## 9. Fluxo de Dados

### 9.1 Busca de Imoveis

```
Frontend (React)
  |
  | fetchProperties(filters)
  v
GET /api/properties?purpose=comprar&city=...
  |
  | kenloConfig.properties.apiKey existe?
  |
  +--> SIM: KenloPropertyGateway
  |         |
  |         | GET {KENLO_OPEN_API_URL}/v1/properties?agencyID=...&city=...
  |         | Headers: x-api-key, x-channel-integration-id
  |         v
  |    Kenlo Open API
  |         |
  |         | IKenloPropertyResponse
  |         v
  |    KenloPropertyConverter.convert()
  |         |
  |         | IProperty[]
  |         v
  |    applyLocalFilters() — filtros nao suportados pela API
  |         |
  |         v
  |    { properties: IProperty[], total, page, totalPages }
  |
  +--> NAO: MockPropertyGateway
            |
            | MOCK_PROPERTIES (dados ficticios)
            | Filtros, ordenacao e paginacao local
            v
       { properties: IProperty[], total, page, totalPages }
```

### 9.2 Envio de Lead (Contato)

```
Frontend (Formulario de contato)
  |
  | submitLead({ name, email, phone, propertyCode })
  v
POST /api/leads
  |
  | Validacao: name (obrig.), email (obrig., regex)
  | Construcao de mensagem automatica (se nao fornecida)
  v
KenloLeadsGateway.submitLead()
  |
  | POST http://leads.ingaia.com.br/leads/integration
  | Headers: Authorization: Basic {KENLO_LEADS_TOKEN}
  | Body: { name, email, phone, reference, purpose, message, registerDate }
  v
API Kenlo Leads (CRM)
  |
  +--> 200: { success: true }
  +--> 401: Token invalido (retorna 500 ao frontend com msg generica)
  +--> 400: Campos ausentes (retorna 400 com detalhes)
```

### 9.3 WhatsApp

```
Frontend (Botao WhatsApp)
  |
  | openWhatsApp({ name, email, brokerPhone, propertyCode })
  v
POST /api/whatsapp
  |
  | Validacao: name (obrig.), brokerPhone (obrig.)
  | Construcao da mensagem WhatsApp
  | Montagem do link wa.me com DDI 55
  |
  +--- Em paralelo (nao bloqueante) --->
  |    KenloLeadsGateway.submitLead()
  |    (registra lead com sufixo "[Via WhatsApp]")
  |    leadSent = true/false
  |
  v
Resposta: { success: true, whatsappUrl: "https://wa.me/55...", leadSent: true }
  |
  v
Frontend abre whatsappUrl em nova aba
```

### 9.4 Agendamento de Visita

```
Frontend (Formulario de agendamento)
  |
  | scheduleVisit({ name, email, phone, propertyCode, date, time })
  v
POST /api/visits
  |
  | Validacao: 6 campos obrigatorios
  | Formatacao da data (pt-BR, extenso)
  | Construcao da mensagem de agendamento:
  |   "Agendamento de visita — Imovel AP0005
  |    Data: segunda-feira, 20 de marco de 2026 as 14:00
  |    Nome: Joao da Silva
  |    Telefone: (11) 99999-8888
  |    [Origem: Portal Kenlo - Agendamento de Visita]"
  v
KenloLeadsGateway.submitLead()
  |
  | POST http://leads.ingaia.com.br/leads/integration
  | Body com mensagem de agendamento
  v
API Kenlo Leads (CRM)
  |
  v
Resposta: { success: true, visit: { propertyCode, date, time, name, status: "agendada" } }
```

---

## 10. Como Ativar a Integracao

### Passo 1: Copiar o arquivo de exemplo

```bash
cp .env.example .env.local
```

### Passo 2: Obter credenciais junto a Kenlo

Solicitar a equipe Kenlo:
1. **API Key** para a Kenlo Open API
2. **Channel Integration ID** do canal de integracao
3. **Agency ID** da imobiliaria
4. **Token Basic Auth** para a API de leads

### Passo 3: Preencher as variaveis

```env
# Portal
NEXT_PUBLIC_SITE_URL=https://www.minhaimobiliaria.com.br
NEXT_PUBLIC_LEAD_SOURCE=portal-minha-imobiliaria

# Kenlo Open API (Imoveis)
KENLO_OPEN_API_URL=https://kenlo-open-api.kenlo.io      # URL de producao
KENLO_API_KEY=sua-api-key-aqui
KENLO_CHANNEL_INTEGRATION_ID=12345
KENLO_AGENCY_ID=seu-agency-id

# Kenlo Leads API (CRM)
KENLO_LEADS_API_URL=http://leads.ingaia.com.br
KENLO_LEADS_TOKEN=seu-token-basic-auth

# Kenlo Complements API
KENLO_COMPLEMENTS_API_URL=https://imob-leads-complements-api.kenlo.io
```

### Passo 4: Verificar a configuracao

```bash
npm run dev
# Acessar http://localhost:3000/api/health
```

Resposta esperada (tudo configurado):

```json
{
  "status": "ok",
  "integrations": {
    "kenloProperties": "configured",
    "kenloLeads": "configured"
  }
}
```

### Passo 5: Testar a busca de imoveis

```bash
curl http://localhost:3000/api/properties?page=1&perPage=5
```

Se retornar imoveis da API Kenlo, a integracao esta ativa.

### Notas Importantes

- **Sem credenciais:** O portal funciona normalmente com dados mock. Ideal para desenvolvimento.
- **Apenas API Key:** Busca de imoveis real, envio de leads falha.
- **Apenas Leads Token:** Busca de imoveis mock, envio de leads funciona.
- **Ambos configurados:** Integracao completa.
- **URLs de staging vs producao:** O `.env.example` usa URLs de staging. Para producao, solicitar as URLs corretas a Kenlo.

---

## 11. Diagrama de Arquitetura

```
┌─────────────────────────────────────────────────────────────────────┐
│                         NAVEGADOR (Cliente)                        │
│                                                                     │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │                   Presentation Layer                          │   │
│  │  React Components + Pages (Next.js App Router)                │   │
│  │  ┌─────────┐  ┌─────────┐  ┌──────────┐  ┌──────────┐      │   │
│  │  │  Busca   │  │ Detalhe │  │Favoritos │  │   Lya    │      │   │
│  │  │ /busca   │  │/imovel/ │  │/favoritos│  │  /lya    │      │   │
│  │  └────┬─────┘  └────┬────┘  └──────────┘  └──────────┘      │   │
│  │       │              │                                        │   │
│  │       v              v                                        │   │
│  │  ┌────────────────────────────┐                               │   │
│  │  │  src/infra/services/api.ts │  Client-side API service      │   │
│  │  │  fetchProperties()         │  (nunca expoe tokens)         │   │
│  │  │  submitLead()              │                               │   │
│  │  │  openWhatsApp()            │                               │   │
│  │  │  scheduleVisit()           │                               │   │
│  │  └────────────┬───────────────┘                               │   │
│  └───────────────│───────────────────────────────────────────────┘   │
│                  │ HTTP (fetch relativo /api/*)                      │
└──────────────────│──────────────────────────────────────────────────┘
                   │
                   v
┌──────────────────────────────────────────────────────────────────────┐
│                       SERVIDOR (Next.js BFF)                         │
│                                                                      │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │                      API Routes Layer                          │  │
│  │  /api/health      GET   — Health check                        │  │
│  │  /api/properties  GET   — Busca de imoveis                    │  │
│  │  /api/properties/:id GET — Detalhe do imovel                  │  │
│  │  /api/leads       POST  — Envio de lead                       │  │
│  │  /api/whatsapp    POST  — Lead + link WhatsApp                │  │
│  │  /api/visits      POST  — Agendamento de visita               │  │
│  └───────┬────────────────────────────┬───────────────────────────┘  │
│          │                            │                              │
│          v                            v                              │
│  ┌───────────────────┐  ┌──────────────────────────┐                │
│  │  Domain Layer      │  │  Infrastructure Layer     │                │
│  │                    │  │                           │                │
│  │  Models:           │  │  Config:                  │                │
│  │  - IProperty       │  │  - kenloConfig            │                │
│  │  - ILead           │  │                           │                │
│  │  - IVisit          │  │  Gateways:                │                │
│  │  - IAgent          │  │  ┌─────────────────────┐  │                │
│  │                    │  │  │KenloPropertyGateway │──│── API Kenlo    │
│  │  Interfaces:       │  │  │  (API real)         │  │   Open API     │
│  │  - PropertyGateway │  │  └─────────────────────┘  │                │
│  │  - LeadGateway     │  │  ┌─────────────────────┐  │                │
│  │  - VisitGateway    │  │  │MockPropertyGateway  │  │                │
│  │  - HttpClient      │  │  │  (dados ficticios)  │  │                │
│  │                    │  │  └─────────────────────┘  │                │
│  │  Use Cases:        │  │  ┌─────────────────────┐  │                │
│  │  - SearchProperties│  │  │KenloLeadsGateway    │──│── API Kenlo    │
│  │  - SubmitLead      │  │  │  (CRM ingaia)       │  │   Leads        │
│  │                    │  │  └─────────────────────┘  │                │
│  │                    │  │                           │                │
│  │                    │  │  Converters:              │                │
│  │                    │  │  - KenloPropertyConverter │                │
│  └────────────────────┘  └──────────────────────────┘                │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘
                   │                            │
                   v                            v
        ┌──────────────────┐         ┌─────────────────────┐
        │  Kenlo Open API  │         │  Kenlo Leads API    │
        │  (Imoveis)       │         │  (CRM ingaia)       │
        │                  │         │                     │
        │  GET /v1/        │         │  POST /leads/       │
        │    properties    │         │    integration      │
        │                  │         │                     │
        │  Auth:           │         │  Auth:              │
        │  x-api-key       │         │  Basic {token}      │
        │  x-channel-id    │         │                     │
        └──────────────────┘         └─────────────────────┘
```

---

## Apendice A: Scripts Disponiveis

| Script | Comando | Descricao |
|---|---|---|
| `dev` | `next dev` | Servidor de desenvolvimento |
| `build` | `next build` | Build de producao |
| `start` | `next start` | Servidor de producao |
| `typecheck` | `tsc --noEmit --skipLibCheck` | Verificacao de tipos |
| `lint` | `biome check .` | Linting com Biome |
| `lint:fix` | `biome check . --write` | Auto-fix de lint |
| `test` | `vitest run --passWithNoTests` | Rodar testes |
| `test:watch` | `vitest` | Testes em modo watch |
| `test:coverage` | `vitest run --coverage` | Testes com cobertura |

## Apendice B: Otimizacoes Experimentais

```typescript
experimental: {
  optimizePackageImports: ['@fluentui/react-icons'],
}
```

O Next.js otimiza automaticamente os imports de `@fluentui/react-icons`, fazendo tree-shaking para incluir apenas os icones efetivamente utilizados, reduzindo significativamente o bundle size.

## Apendice C: Compressao

A compressao gzip/brotli esta habilitada via `compress: true` no `next.config.ts`. Em producao com CDN (Vercel, Cloudflare), a compressao e geralmente tratada pela CDN com melhor performance.

---

> **Documento gerado em Março de 2026.**
> **Projeto:** Kenlo Portal | **Versao:** 1.0.0
