import { getTenantConfig } from '@/infra/config/tenant'

/**
 * Ideias de busca em linguagem natural sugeridas no chat (balão fechado +
 * chips ao abrir). São tenant-aware: no Prontos falam de imóveis PRONTOS por
 * bairro ("2 dormitórios em Moema"); no resto, o conjunto de lançamentos.
 *
 * Bairros do Prontos escolhidos entre os que mais aparecem no catálogo real
 * (Moema, Vila Nova Conceição, Campo Belo, Brooklin, Pinheiros, Santana…).
 */
const PRONTOS_IDEAS = [
  '2 dormitórios em Moema',
  'Apartamento pronto na Vila Nova Conceição',
  '3 quartos com vaga no Campo Belo',
  'Cobertura pronta no Brooklin',
  'Studio para alugar em Pinheiros',
  'Imóveis até R$ 1 milhão em Santana',
]

const LANCAMENTOS_IDEAS = [
  'Empreendimentos perto do metrô Vila Mariana',
  'Studios prontos na Santa Cecília',
  '2 quartos até R$ 1 milhão em Moema',
  'Lançamentos em Pinheiros',
  'Perto da estação Faria Lima',
  'Apartamentos com varanda gourmet',
]

/** Tenant ativo é o Prontos? (base pra sugestões prontos-flavored). */
export function isProntos(): boolean {
  return getTenantConfig().tenant === 'prontos'
}

/** Ideias de busca do tenant ativo. */
export function chatIdeas(): string[] {
  return isProntos() ? PRONTOS_IDEAS : LANCAMENTOS_IDEAS
}
