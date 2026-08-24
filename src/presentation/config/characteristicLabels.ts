/**
 * Rótulos em português para as características de imóvel que vêm da Kenlo.
 *
 * POR QUE EXISTE (pedido do Pedro, 07/08/2026): a ficha do Prontos listava a
 * chave crua da API em "Características do condomínio" — `bathroom_cabinet`,
 * `power_generator`, `dinning_area`. Levantamento no Mongo
 * (`ABY-SITE.catalogo_imoveis_prontos`, 1.278 docs): **83 características
 * distintas, todas em inglês** — 53 com `_` e 30 sem (`gate`, `kitchen`,
 * `pool`, `elevator`...). Só tirar o underscore resolveria metade e deixaria o
 * resto em inglês num site brasileiro, então aqui é tradução de verdade.
 *
 * Chave nova da Kenlo (a lista muda sem avisar) cai no fallback de
 * `labelCaracteristica`, que troca `_` por espaço e capitaliza — nunca mais
 * aparece `snake_case` na tela, mesmo sem tradução.
 *
 * Rótulo em português que já venha pronto (é o caso do catálogo Abyara, que sai
 * da planilha) passa incólume: não está no mapa e o fallback só mexe em `_` e na
 * primeira letra, então "Salão de Festas" continua "Salão de Festas".
 */
export const CHARACTERISTIC_LABELS: Record<string, string> = {
  // ── Estrutura e ambientes ──
  backyard: 'Quintal',
  balcony: 'Varanda',
  veranda: 'Varanda',
  veranda_gourmet: 'Varanda gourmet',
  winter_garden: 'Jardim de inverno',
  mezzanine: 'Mezanino',
  double_height: 'Pé-direito duplo',
  half_bathroom: 'Lavabo',
  closet: 'Closet',
  pantry: 'Despensa',
  cellar: 'Adega',
  office: 'Escritório',
  kitchen: 'Cozinha',
  dinning_area: 'Sala de jantar',
  laundry_room: 'Lavanderia',
  has_laundry: 'Lavanderia',
  maid_room: 'Quarto de serviço',
  maid_bathroom: 'Banheiro de serviço',
  reversible_bedroom: 'Quarto reversível',
  fireplace: 'Lareira',
  deck: 'Deck',
  solarium: 'Solário',
  shed: 'Galpão',
  storehouse: 'Depósito',
  cabin: 'Cabana',
  beach_house: 'Casa de praia',
  truck_garage: 'Garagem para caminhão',

  // ── Armários ──
  bathroom_cabinet: 'Armário no banheiro',
  dorm_cabinet: 'Armário no dormitório',
  hallway_cabinet: 'Armário no corredor',
  living_room_cabinet: 'Armário na sala',
  tv_room_cabinet: 'Armário na sala de TV',
  office_cabinet: 'Armário no escritório',
  service_area_cabinet: 'Armário na área de serviço',
  maid_dormitory_cabinet: 'Armário no quarto de serviço',
  wardrobe_kitchen: 'Armário na cozinha',

  // ── Pisos ──
  porcelain_floor: 'Piso em porcelanato',
  ceramic_floor: 'Piso cerâmico',
  marble_floor: 'Piso em mármore',
  granite_floor: 'Piso em granito',
  slate_floor: 'Piso em ardósia',
  wood_floor: 'Piso de madeira',
  board_floor: 'Piso em tábua corrida',
  laminate_floor: 'Piso laminado',
  vinyl_floor: 'Piso vinílico',
  burnt_cement_floor: 'Piso em cimento queimado',
  cold_floor: 'Piso frio',
  heated_floor: 'Piso aquecido',
  counterfloor: 'Contrapiso',
  carpet: 'Carpete',
  acrylic_carpet_floor: 'Carpete acrílico',
  nylon_carpet_floor: 'Carpete de náilon',
  wooden_carpet_floor: 'Carpete de madeira',

  // ── Lazer e áreas comuns ──
  pool: 'Piscina',
  sauna: 'Sauna',
  hot_tub: 'Hidromassagem',
  playground: 'Playground',
  barbecue_grill: 'Churrasqueira',
  changing_room: 'Vestiário',
  soccer_field: 'Campo de futebol',
  sport_field: 'Quadra poliesportiva',
  tennis_court: 'Quadra de tênis',

  // ── Serviços e segurança ──
  elevator: 'Elevador',
  reception: 'Portaria',
  condo_caretaker: 'Zelador',
  gate: 'Portão',
  intercom: 'Interfone',
  alarm: 'Alarme',

  // ── Instalações ──
  air_conditioning: 'Ar-condicionado',
  gas_heating: 'Aquecimento a gás',
  solar_energy_heating: 'Aquecimento solar',
  power_generator: 'Gerador de energia',
  electrical: 'Rede elétrica',
  water: 'Água encanada',
  sewer_system: 'Rede de esgoto',
  voltage_220: 'Voltagem 220V',
  paving: 'Pavimentação',
  internet: 'Internet',
  cable_tv: 'TV a cabo',

  // ── Condições ──
  furnished: 'Mobiliado',
  semi_furnished: 'Semimobiliado',
  pet_friendly: 'Aceita pets',
  no_condominium: 'Sem condomínio',
}

/**
 * Rótulo exibível de uma característica. Fora do mapa, humaniza a chave em vez
 * de mostrar `snake_case` cru — vale para chave nova da Kenlo e não estraga
 * texto que já venha em português.
 */
export function labelCaracteristica(raw: string): string {
  const chave = raw.trim().toLowerCase()
  const conhecido = CHARACTERISTIC_LABELS[chave]
  if (conhecido) return conhecido

  const limpo = raw.trim().replace(/_/g, ' ')
  return limpo.charAt(0).toUpperCase() + limpo.slice(1)
}
