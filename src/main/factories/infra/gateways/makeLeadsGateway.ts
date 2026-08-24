import { StubLeadsGateway } from '@/infra/gateways/StubLeadsGateway'

/**
 * Cria o gateway de leads do tenant ativo.
 *
 * A integração Kenlo/ingaia é LEGADO e não é usada. Até o fluxo de leads Laik
 * (P4, do Pedro) ficar pronto, usamos um stub que apenas registra o lead.
 *
 * Ponto de extensão (P4): instanciar o gateway de leads Laik aqui.
 */
export function makeLeadsGateway(): StubLeadsGateway {
  return new StubLeadsGateway()
}
