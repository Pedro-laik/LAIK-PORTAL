# E4 — Configuração de Imagens via Cloudflare R2

## O que é o E4

Tarefa da divisão de responsabilidades do projeto Abyara/Laik.  
Responsável: **Eric**  
Dependência: **P3** (LaikPropertyGateway — Pedro)

O objetivo é fazer com que os imóveis da Abyara exibam imagens reais vindas do bucket
Cloudflare R2 chamado **ABY-SITE**, em vez de aparecerem sem foto.

---

## Estado atual (o que foi feito)

### 1. Hostname do R2 liberado no Next.js (`next.config.ts`)

O Next.js bloqueia por padrão qualquer imagem externa que não esteja na lista de
`remotePatterns`. Pedro adicionou o hostname do bucket R2 da Abyara:

```ts
// next.config.ts
images: {
  remotePatterns: [
    { protocol: 'https', hostname: 'images.unsplash.com' },
    { protocol: 'https', hostname: 'upload.wikimedia.org' },
    // ✅ ADICIONADO — bucket R2 da Abyara
    { protocol: 'https', hostname: 'pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev' },
  ],
}
```

**Efeito:** qualquer URL do tipo
`https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/nome-do-arquivo.jpg`
já é aceita e otimizada pelo `next/image` sem erro.

---

### 2. Componente `PropertyImage` criado

**Arquivo:** `src/presentation/components/PropertyImage/PropertyImage.tsx`

Componente inteligente que:
- Se receber `src` com URL válida → renderiza a imagem normalmente
- Se `src` for vazio ou undefined → exibe placeholder "Foto em breve" com branding do tenant

```tsx
export const PropertyImage = ({ src, title, ...props }) => {
  if (!src) {
    return <PropertyImagePlaceholder title={title} />
  }
  return <img src={src} alt={title} {...props} />
}
```

O placeholder `PropertyImagePlaceholder`:
- Fundo cinza claro com grid pontilhado
- Card centralizado com nome do tenant (`branding.name`) + texto "Foto em breve"
- Visual limpo, sem quebrar o layout

---

### 3. `PropertyImage` plugado em todos os cards e galeria

O componente foi integrado em **5 lugares** para substituir o tratamento anterior
de imagem vazia:

| Arquivo | Onde usa |
|---------|----------|
| `src/presentation/pages/home/components/PropertyCard/PropertyCard.tsx` | Cards da home |
| `src/presentation/pages/home/components/PropertyListingFeatured/PropertyListingFeatured.tsx` | Seção de destaques |
| `src/presentation/pages/search/components/SearchPropertyCard.tsx` | Cards da busca |
| `src/presentation/components/PropertyCardCompact/PropertyCardCompact.tsx` | Cards compactos (favoritos, visitas) |
| `src/presentation/pages/property/components/PhotoGallery.tsx` | Galeria do detalhe do imóvel |

**Resultado prático:** nenhum card quebra ou exibe imagem vazia — todos mostram
o placeholder "Foto em breve" até as imagens reais chegarem.

---

## O que AINDA FALTA (pendente)

### Mapeamento de imagens no converter

**Arquivo:** `src/infra/converters/AbyaraPropertyConverter.ts`, linha 88

```ts
// ESTADO ATUAL — imagem sempre vazia:
return {
  id: slugifyName(p.name),
  title: p.name,
  image: '',      // ← TODO (E4): casar imagem do ABY-SITE/R2 por nome do empreendimento
  images: [],     // ← mesmo problema
  ...
}
```

Para completar o E4, quando o Pedro confirmar o padrão de nome dos arquivos no
bucket, essa função precisa construir a URL completa da imagem assim:

```ts
// COMO DEVE FICAR (exemplo hipotético):
const BASE_URL = 'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev'

function buildImageUrl(name: string): string {
  const slug = slugifyName(name)
  return `${BASE_URL}/${slug}.jpg`
}

return {
  image: buildImageUrl(p.name),
  images: [buildImageUrl(p.name)],
  ...
}
```

---

## Por que está bloqueado no Pedro

Para construir a URL da imagem no converter, precisamos de **duas informações**
que só o Pedro (ou quem gerencia o bucket R2) tem:

### Informação 1 — Padrão de nome dos arquivos

Como as imagens estão nomeadas no bucket ABY-SITE?  
Exemplos de possibilidades:

| Padrão | URL resultante |
|--------|---------------|
| Slug do nome | `opera-brooklin.jpg` |
| Nome com espaços | `Opera Brooklin.jpg` |
| Pasta por empreendimento | `opera-brooklin/capa.jpg` |
| ID numérico | `12345.jpg` |
| Nome original da planilha | `Ópera Brooklin.jpg` |

### Informação 2 — Extensão dos arquivos

As imagens são `.jpg`? `.webp`? `.png`? Ou misto?

---

## Fluxo completo de dados (quando estiver 100%)

```
Planilha Google Sheets (SDR_LAIK)
         ↓
  AbyaraPropertyGateway
  POST /site/properties/search
         ↓
  AbyaraPropertyConverter
  convertAbyaraProperty(row)
         ↓
  IProperty {
    id: "opera-brooklin",
    title: "Ópera Brooklin",
    image: "https://pub-15cb...r2.dev/opera-brooklin.jpg",  ← E4 completa isso
    images: ["https://pub-15cb...r2.dev/opera-brooklin.jpg"]
  }
         ↓
  /api/properties (BFF Next.js)
         ↓
  PropertyImage component
  → se image != '' → <img src={image} />
  → se image == '' → <PropertyImagePlaceholder /> "Foto em breve"
```

---

## Arquivos relevantes

| Arquivo | Papel |
|---------|-------|
| `next.config.ts` | Libera o hostname R2 para o next/image |
| `src/infra/converters/AbyaraPropertyConverter.ts` | **Onde o mapeamento precisa ser feito** |
| `src/presentation/components/PropertyImage/PropertyImage.tsx` | Componente de imagem com placeholder |
| `src/presentation/components/PropertyImage/index.ts` | Export do componente |

---

## Resumo

| Item | Status |
|------|--------|
| R2 hostname em `next.config.ts` | ✅ Feito (Pedro) |
| Componente `PropertyImage` com placeholder | ✅ Feito (Pedro) |
| `PropertyImage` em todos os cards/galeria | ✅ Feito (Pedro) |
| Mapeamento `nome → URL da imagem` no converter | ❌ Pendente (aguarda padrão do bucket — Pedro) |

**Quando o Pedro informar o padrão de nome dos arquivos no bucket ABY-SITE,
o E4 é concluído em menos de 30 minutos — é uma alteração de ~5 linhas no converter.**
