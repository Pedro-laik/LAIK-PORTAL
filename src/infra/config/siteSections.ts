// ⚠️ PLACEHOLDER DO FUTURO PAINEL ADMIN — config TEMPORÁRIO.
//
// Este arquivo é uma camada de configuração das seções editáveis da home
// (seleção, destaques, depoimentos, links populares). Hoje os valores são
// fixos aqui; a intenção é que, no futuro, este objeto venha de um painel
// admin / banco. Por isso ele foi mantido isolado e simples: para migrar,
// basta trocar a fonte de `siteSections` (ex.: fetch/CMS) sem mexer nos
// componentes, ou remover este arquivo e voltar aos defaults inline.
//
// Regras de leitura nos componentes:
// - `enabled: false`  => a seção inteira não renderiza.
// - títulos vêm sempre do config (`title` / `titles`).
// - listas vazias não renderizam a subseção correspondente.

/** Quais categorias de links populares mostrar. 'all' = todas as existentes. */
export type PopularLinksShow = 'bairros' | 'condominios' | 'cidades' | 'all'

/** Tipos de imóveis exibidos na seção de destaques. */
export type DestaqueType = 'prontos' | 'lancamentos'

export interface SelecaoSectionConfig {
  enabled: boolean
  title: string
}

export interface DestaquesSectionConfig {
  enabled: boolean
  title: string
  types: DestaqueType[]
}

export interface DepoimentosSectionConfig {
  enabled: boolean
  title: string
}

export interface PopularLinksTitles {
  bairros: string
  condominios: string
  cidades: string
}

export interface PopularLinksSectionConfig {
  enabled: boolean
  show: PopularLinksShow
  titles: PopularLinksTitles
}

export interface BuscasPopularesSectionConfig {
  enabled: boolean
  title: string
}

export interface SiteSectionsConfig {
  selecao: SelecaoSectionConfig
  destaques: DestaquesSectionConfig
  depoimentos: DepoimentosSectionConfig
  popularLinks: PopularLinksSectionConfig
  buscasPopulares: BuscasPopularesSectionConfig
}

/**
 * Configuração default das seções editáveis da home.
 *
 * Default sensato: tudo habilitado e `popularLinks.show: 'all'`.
 * Os títulos refletem os textos hoje usados na home.
 */
export const siteSections: SiteSectionsConfig = {
  selecao: {
    enabled: true,
    title: 'Nossa seleção de imóveis',
  },
  // Só UMA seção de destaque na home (pedido Abyara — apareciam as duas).
  // Mantemos "Nossa seleção" (carrossel) e desligamos "Destaques" (grid duplicado).
  // No futuro painel admin isso vira uma escolha.
  destaques: {
    enabled: false,
    title: 'Destaques',
    types: ['prontos', 'lancamentos'],
  },
  depoimentos: {
    // Religado em 05/08/2026 (pedido Ygor: "incluir área de depoimentos") — mas
    // AGORA O CONTEÚDO VEM DO PAINEL, não do código. Os 4 depoimentos inventados
    // (Joaquim/João/Jessica/Joana) que motivaram o desligamento não existem mais.
    // Este `enabled` virou só o interruptor geral: com ele ligado e nenhum
    // depoimento cadastrado, a seção continua sem aparecer.
    enabled: true,
    title: 'Depoimentos de clientes',
  },
  // Mostra SÓ uma categoria (pedido Pedro): bairros. As outras (empreendimentos/
  // cidades) o time habilita depois pelo painel admin trocando `show`.
  popularLinks: {
    enabled: true,
    show: 'bairros',
    titles: {
      bairros: 'Bairros populares em São Paulo',
      // "Empreendimentos em destaque" é o carrossel visual (section[2]); aqui são
      // links de texto pra explorar por empreendimento — título distinto.
      condominios: 'Explore por empreendimento',
      cidades: 'Cidades atendidas',
    },
  },
  // Seção de SEO: termos de busca que induzem tráfego (pedido Abyara). Layout
  // igual ao de "Bairros populares", logo abaixo dele.
  buscasPopulares: {
    enabled: true,
    title: 'Buscas mais populares',
  },
}

export default siteSections
