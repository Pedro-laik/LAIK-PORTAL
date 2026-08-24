// Configuração multi-tenant do portal.
//
// O portal serve vários clientes (tenants) a partir do mesmo código.
// Quem decide qual tenant está ativo é a env NEXT_PUBLIC_TENANT.
// Aqui ficam APENAS dados públicos (branding, domínio, URLs) — seguros
// para ir ao client. Segredos (API keys, tokens) NUNCA entram aqui:
// continuam server-side em variáveis de ambiente (ver kenlo.ts / factories).

import type { AssistantKey } from '@/domain/models/chat'

export type Tenant = 'abyara' | 'laik' | 'kenlo' | 'prontos'

export const DEFAULT_TENANT: Tenant = 'laik'

export interface TenantSocial {
  instagram?: string
  facebook?: string
  linkedin?: string
  youtube?: string
}

export interface TenantBranding {
  /** Nome de exibição da marca (navbar, títulos, etc.) */
  name: string
  /** Razão social / nome institucional para textos legais e rodapé */
  legalName: string
  /** Cor primária da marca (hex) — usada pelo branding (E2) */
  primaryColor: string
  /** Texto alternativo do logo (acessibilidade) */
  logoAriaLabel: string
  /** Caminho do logo CLARO (branco) em /public, para fundo escuro (header transparente,
   *  rodapé, marca d'água). Vazio => usa o logo textual de fallback. */
  logoSrc?: string
  /** Caminho do logo ESCURO (navy) em /public, para fundo claro (header branco).
   *  Vazio => cai no fallback textual/vetor. */
  logoSrcDark?: string
  /** Frase curta institucional (usada no rodapé) */
  tagline: string
  /** Telefone principal de contato */
  phone: string
  /** Número do CRECI da imobiliária — obrigatório no rodapé de quem anuncia
   *  intermediação imobiliária (Lei 6.530/78, art. 4º). Vazio => não exibe. */
  creci?: string
  /** Endereço da sede, como aparece no rodapé (uma linha). */
  address?: string
  /** WhatsApp (opcional) */
  whatsapp?: string
  /** E-mail (opcional) */
  email?: string
  /** Links de redes sociais */
  social: TenantSocial
}

/**
 * Conteúdo institucional que é do CLIENTE, não do produto.
 *
 * Existe porque estas diferenças estavam espalhadas em `tenant === 'prontos'`
 * dentro de componente (hero, rodapé, /sobre). Num portal white-label isso não
 * escala: um tenant novo herdava silenciosamente o institucional da Abyara —
 * página "30 anos", lojas físicas, headline "Abyara: mais que imóveis". Aqui
 * cada tenant DECLARA o que tem, e o componente só lê.
 */
export interface TenantInstitutional {
  /** Tem página de aniversário da marca (/30-anos)? Só a Abyara tem. */
  anniversaryPage: boolean
  /** Tem lojas físicas pra listar (/lojas)? */
  storesPage: boolean
  /** Imagem de fundo do hero da home (caminho em /public). */
  heroImage: string
  /** Headline do hero da home. */
  heroHeadline: string
  /** Linha de apoio abaixo da headline do hero. */
  heroSubheadline: string
}

export interface TenantConfig {
  /** Identificador do tenant */
  tenant: Tenant
  /** Valor enviado no header `domain` para a API de dados (ex.: 'abyara', 'laik.com.br') */
  domain: string
  /** Versão do banco usada por este tenant (header `db-version`): 'prod' | 'staging' */
  dbVersion: string
  /** agencyId usado na integração de imóveis (legado Kenlo) */
  agencyId: string
  /** URL pública do site (canonical, sitemap, metadata) */
  siteUrl: string
  /** Origem do lead reportada ao CRM */
  leadSource: string
  /**
   * O site pode entregar o contato do usuário ao CRM (Sigavi), via handoff do SDR?
   *
   * `false` = ambiente de demonstração: o chat CONVERSA normalmente, mas o BFF
   * nunca repassa `authenticated`/nome/telefone pro SDR, que é o gatilho do
   * handoff. Sem isso, uma conversa de demo criaria lead de verdade no CRM de
   * um cliente. Trava fica no SERVIDOR (`/api/chat`) de propósito: o client não
   * tem como burlar.
   */
  crmHandoff: boolean
  /** Assistente de chat padrão do tenant: 'may' no Prontos (imóveis prontos),
   *  'gaby' no resto (lançamentos). A troca dinâmica gaby↔may continua por cima. */
  defaultAssistant: AssistantKey
  /** Dados visuais/institucionais consumidos pelo branding (E2) */
  branding: TenantBranding
  /** Institucional específico do cliente (páginas próprias, hero). */
  institutional: TenantInstitutional
}

// Registro de configuração por tenant.
// Valores de agencyId/domain reais de Abyara e Laik devem ser confirmados
// com o Pedro (P1/P3) — os placeholders abaixo deixam a estrutura pronta.
const tenantConfigs: Record<Tenant, TenantConfig> = {
  abyara: {
    tenant: 'abyara',
    domain: process.env.NEXT_PUBLIC_ABYARA_DOMAIN || 'abyara',
    dbVersion: process.env.NEXT_PUBLIC_DB_VERSION || 'prod',
    agencyId: process.env.ABYARA_AGENCY_ID || '',
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL || 'https://www.abyara.com.br',
    leadSource: 'portal-abyara',
    // Site de produção da Abyara: handoff ligado.
    crmHandoff: true,
    defaultAssistant: 'gaby',
    branding: {
      name: 'Abyara',
      // Razão social CONFIRMADA (07/08/2026) pelo Aviso de Privacidade publicado no
      // próprio site, que nomeia a controladora dos dados: "Quantum Partners
      // Intermediação Imobiliária LTDA". Antes daqui era "Abyara Quantum", que
      // ninguém tinha confirmado. Não é detalhe: `legalName` sai no copyright do
      // rodapé, nos metadados de autoria e no JSON-LD que o Google indexa.
      legalName: 'Quantum Partners Intermediação Imobiliária LTDA',
      // TODO(confirmar): hex oficial da marca. Site usa azul; valor abaixo é aproximado.
      primaryColor: '#1B3A6B',
      logoAriaLabel: 'Abyara',
      // Logo oficial "30 anos" (recortado do JPEG enviado, fundo preto removido).
      // Branca+vermelha p/ fundo escuro (header transparente, rodapé, marca d'água);
      // navy+vermelha p/ header branco (derivada recolorindo o branco→navy).
      logoSrc: '/abyara-30-branca.png',
      logoSrcDark: '/abyara-30-navy.png',
      tagline:
        'Encontre o imóvel ideal com a Abyara. Lançamentos e imóveis prontos em São Paulo.',
      phone: '(11) 5056-5456',
      // Dados conferidos no institucional da própria Abyara em 06/08/2026
      // (rodapé de abyaraprontos.com.br). CNPJ ainda pendente: não aparece em
      // canal público nenhum, foi pedido ao Marketing.
      creci: '42766J',
      address: 'Av. Ibirapuera, 2332 — Conj. 52, Torre 1 — Moema, São Paulo/SP',
      // WhatsApp da Gaby (SDR conversacional da Abyara), confirmado pelo Erick em
      // 06/08/2026. Antes estava 5511974199124, que é o número do ABYARA PRONTOS
      // (confere no rodapé de abyaraprontos.com.br): o site de lançamentos mandava
      // o cliente pro atendimento do site de prontos.
      whatsapp: '5511974622305',
      email: 'faleconosco@abyara.com.br',
      social: {
        instagram: 'https://www.instagram.com/abyarabrokers',
      },
    },
    institutional: {
      anniversaryPage: true,
      storesPage: true,
      heroImage: '/aby-30anos-nova.jpg',
      heroHeadline: 'Abyara: mais que imóveis. Pessoas e história.',
      heroSubheadline:
        'Experiência para comprar, vender e investir há mais de 30 anos.',
    },
  },
  // Portal LAIK — a versão white-label do produto. É o tenant DEFAULT deste repo.
  //
  // O catálogo é o MESMO do Abyara/lançamentos (busca do sdr-laik): a decisão foi
  // reusar os imóveis da Abyara em vez de montar uma fonte de dados nova. Ou
  // seja, os DADOS são de cliente, a MARCA e o assistente são da Laik.
  //
  // Institucional: nenhum. A Laik não tem "30 anos" nem loja física pra listar, e
  // texto institucional inventado em site é o erro mais caro deste projeto (ver o
  // cabeçalho de SobrePage.tsx). Campos sem fonte confirmada ficam VAZIOS — o
  // rodapé e o /sobre já sabem esconder o que não existe.
  laik: {
    tenant: 'laik',
    domain: process.env.NEXT_PUBLIC_LAIK_DOMAIN || 'abyara',
    dbVersion: process.env.NEXT_PUBLIC_DB_VERSION || 'prod',
    agencyId: process.env.ABYARA_AGENCY_ID || '',
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL || 'https://www.laik.com.br',
    leadSource: 'portal-laik',
    // DEMO: o chat responde, mas NUNCA vira lead no Sigavi. Ver crmHandoff.
    crmHandoff: false,
    defaultAssistant: 'laik',
    branding: {
      name: 'Laik',
      legalName: 'Laik',
      // Hex OFICIAL da marca, amostrado do logo enviado pelo Ygor em 24/08/2026
      // (`docs/2.jpeg`): a tinta ocupa 34% dos pixels e é exatamente #021F94.
      // Antes aqui havia #298EE6, herdado do tenant kenlo legado, que nunca
      // tinha sido confirmado com ninguém.
      primaryColor: '#021F94',
      logoAriaLabel: 'Laik',
      // Logo oficial. Os arquivos vieram como JPEG com fundo #F7F7F7 sólido —
      // usados assim, deixariam uma caixa cinza no header transparente e no
      // rodapé escuro. As PNGs abaixo têm alpha derivado da luminância (mantém
      // o anti-aliasing) e a branca é o mesmo alpha recolorido, para fundo
      // escuro. Mesma abordagem já usada no logo da Abyara.
      logoSrc: '/laik-branca.png',
      logoSrcDark: '/laik-navy.png',
      tagline: 'Encontre o imóvel ideal com a Laik.',
      // Sem CRECI/CNPJ/endereço/WhatsApp confirmados da Laik — ficam vazios de
      // propósito. ⚠️ Antes de anunciar intermediação imobiliária num domínio
      // próprio, o CRECI é OBRIGATÓRIO no rodapé (Lei 6.530/78, art. 4º).
      phone: '',
      whatsapp: '',
      social: {},
    },
    institutional: {
      anniversaryPage: false,
      storesPage: false,
      // Imagem neutra (parque), a mesma que o tenant prontos usa — não carrega
      // marca de cliente nenhuma.
      heroImage: '/parque-ibira.png',
      heroHeadline: 'O imóvel certo, com quem entende de imóvel.',
      heroSubheadline:
        'Busca inteligente, atendimento por IA e um time pra fechar negócio.',
    },
  },
  // Abyara Prontos: MESMO site/painel do Abyara, mas o catálogo vem da Kenlo
  // (sync automático → coleção `catalogo_imoveis_prontos`) e o chat é a May, não
  // a Gaby. Domínio-alvo prontos.abyara.com.br (ainda não em produção).
  // Logo próprio "ABYARA PRONTOS" (recebido 2026-08-05): derivado do PNG oficial
  // `Logo azul prontos.png` — código de gráfica ("42766-J") removido e a variante
  // branca gerada recolorindo o navy (o vermelho da marca é preservado).
  prontos: {
    tenant: 'prontos',
    domain: process.env.NEXT_PUBLIC_PRONTOS_DOMAIN || 'prontos.abyara.com.br',
    dbVersion: process.env.NEXT_PUBLIC_DB_VERSION || 'prod',
    agencyId: process.env.ABYARA_AGENCY_ID || '',
    siteUrl:
      process.env.NEXT_PUBLIC_SITE_URL || 'https://prontos.abyara.com.br',
    leadSource: 'portal-prontos',
    // Site de produção do Abyara Prontos: handoff ligado.
    crmHandoff: true,
    defaultAssistant: 'may',
    branding: {
      name: 'Abyara Prontos',
      // Mesma pessoa jurídica do tenant abyara (mesmo CRECI 42766-J e mesmas
      // unidades) — ver a nota lá em cima sobre a origem desta razão social.
      legalName: 'Quantum Partners Intermediação Imobiliária LTDA',
      primaryColor: '#1B3A6B',
      logoAriaLabel: 'Abyara Prontos',
      logoSrc: '/abyara-prontos-branca.png',
      logoSrcDark: '/abyara-prontos-navy.png',
      tagline:
        'Imóveis prontos para morar com a Abyara. As melhores opções em São Paulo.',
      phone: '(11) 5056-5456',
      // WhatsApp institucional da MAY — passado pelo Ygor em 06/08/2026
      // ("o fale conosco é pra ir pra May, esse número").
      //
      // ⚠️ DIVERGÊNCIA NÃO RESOLVIDA: o Erick apurou, no mesmo dia, que o número
      // do rodapé do abyaraprontos.com.br é 5511974199124 — e deixou registrado
      // que o tenant prontos deveria usar aquele. São dois números diferentes:
      // provavelmente o institucional do site antigo (74199124) vs. o WhatsApp da
      // May, o SDR (93623-4217). Mantido o do Ygor por ser instrução direta e mais
      // recente. CONFIRMAR com os dois antes de divulgar.
      whatsapp: '5511936234217',
      email: 'faleconosco.prontos@abyara.com.br',
      social: {
        instagram: 'https://www.instagram.com/abyaraprontos',
      },
    },
    institutional: {
      // Mesma pessoa jurídica do abyara, então tem as mesmas páginas próprias.
      anniversaryPage: true,
      storesPage: true,
      heroImage: '/parque-ibira.png',
      heroHeadline: 'Abyara: mais que imóveis. Pessoas e história.',
      heroSubheadline:
        'Experiência para comprar, vender e investir há mais de 30 anos.',
    },
  },
  // Tenant legado: mantém o comportamento Kenlo original como fallback.
  kenlo: {
    tenant: 'kenlo',
    domain: '',
    dbVersion: '',
    agencyId: process.env.KENLO_AGENCY_ID || '',
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL || 'https://www.kenlo.com.br',
    leadSource: process.env.NEXT_PUBLIC_LEAD_SOURCE || 'portal-kenlo',
    // Tenant legado, sem site no ar.
    crmHandoff: false,
    defaultAssistant: 'gaby',
    branding: {
      name: 'Kenlo',
      legalName: 'Kenlo',
      primaryColor: '#298EE6',
      logoAriaLabel: 'Kenlo',
      logoSrc: '',
      tagline:
        'Encontre o imóvel dos seus sonhos. As melhores opções de compra, aluguel e temporada.',
      phone: '',
      whatsapp: '',
      social: {},
    },
    institutional: {
      anniversaryPage: false,
      storesPage: false,
      heroImage: '/parque-ibira.png',
      heroHeadline:
        'Encontre o imóvel dos seus sonhos. As melhores opções de compra e aluguel.',
      heroSubheadline: 'Compra, aluguel e temporada em um só lugar.',
    },
  },
}

/**
 * Resolve qual tenant está ativo a partir de NEXT_PUBLIC_TENANT.
 * Cai para DEFAULT_TENANT se a env estiver ausente ou for inválida.
 */
export function resolveTenant(): Tenant {
  const raw = process.env.NEXT_PUBLIC_TENANT?.toLowerCase().trim()
  if (raw && raw in tenantConfigs) {
    return raw as Tenant
  }
  return DEFAULT_TENANT
}

/**
 * Devolve a configuração do tenant ativo (ou de um tenant específico).
 *
 * @example
 * const { branding, domain } = getTenantConfig()
 */
export function getTenantConfig(
  tenant: Tenant = resolveTenant(),
): TenantConfig {
  return tenantConfigs[tenant]
}
