/**
 * Pool de fachadas REAIS dos empreendimentos Abyara (bucket R2 `ABY-SITE.imoveis`).
 *
 * Uso (decisão c/ Pedro, MVP): quando um imóvel NÃO tem foto que case pelo nome,
 * recebe uma fachada genérica deste pool — de forma DETERMINÍSTICA por imóvel
 * (mesma obra → sempre a mesma fachada), pra variar entre os cards sem repetir
 * a mesma imagem em todos. A foto correta do imóvel fica na apresentação (PDF).
 *
 * As 60 URLs abaixo foram extraídas do banco (filenames com "fachada").
 */

// URLs cruas do bucket (com espaços) — encode aplicado abaixo.
const RAW_URLS: string[] = [
  'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/0-PLANIK-JAC-Fachada_02_HR-scaled_20230203175837695.webp',
  'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/0-PLANIK-JAC-Fachada_02_HR-scaled_20230203175851214.webp',
  'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/01 FACHADA DIURNA_20250818132058209.webp',
  'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/01- Magik - MGK- Albuquerque Lins-Fachada-R04A_20260309174413570.webp',
  'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/01-CWHG-Pio XII-Voo Fachada-R02_20230710180938002.webp',
  'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/01-Fachada op2_20240126200825639.webp',
  'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/02 - FACHADA B - FUNDO FALSO_20250415155727243.webp',
  'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/02 - FACHADA B_20240202154714115.webp',
  'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/02 - Fachada_20240529155053115.webp',
  'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/02 - PERSPECTIVA ILUSTRADA DA FACHADA NOTURNA_20250901123547887.webp',
  'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/03 - DETALHE FACHADA VISTA FALSA_20250415173220363.webp',
  'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/04-FACHADA NOTURNA 2-TORRE1C_20250917145732921.webp',
  'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/0-PLANIK-JAC-Fachada_02_HR-scaled_20230203175842645.webp',
  'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/01 - FACHADA A_20240202162438496.webp',
  'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/01 - FACHADA A_20250415153901056.webp',
  'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/01-Fachada op1_20240126201218825.webp',
  'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/01-Habitram-Itapeva-Fachada-R00-1_20250226160613755.webp',
  'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/01-Magik - Brigadeiro-Fachada-R03E_20250609201335498.webp',
  'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/02-FACHADA NOTURNA-TORRE1C_20250917145712674.webp',
  'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/02-Voguel-Detalhe_Fachada_Final_20250612175134123.webp',
  'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/06 - VOO FACHADA B_20240202154756383.webp',
  'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/07 - DETALHE FACHADA_20240202162218895.webp',
  'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/01 - FACHADA A_20250415155946237.webp',
  'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/01-CWHG-Pio XII-Voo Fachada-R02_20230519191334833.webp',
  'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/02_FACHADA_R10_HD-R00_20240829201510876.webp',
  'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/05 - VOO FACHADA_20240202154755903.webp',
  'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/01 - FACHADA A_20250415173143713.webp',
  'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/01 - FACHADA_20250414201222293.webp',
  'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/01 FACHADA DIURNA_20250819130933668.webp',
  'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/01-FACHADA DIURNA-TORRE1C_20250905201130087.webp',
  'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/01-Magik - Barao de Limeira-Fachada-R11_20250319135601849.webp',
  'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/01-Voguel-Fachada_Final_20250612175135310.webp',
  'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/02_FACHADA_R10_HD-R00_20240829201559439.webp',
  'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/01 - FACHADA A_20250415155702715.webp',
  'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/01 - PERSPECTIVA ILUSTRADA DA FACHADA DIURNA_20250901124201174.webp',
  'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/01-Magik-Quadra-Fachada-R03_20240411193027547.webp',
  'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/01-CWHG-Pio XII-Voo Fachada-R02_20230710181702557.webp',
  'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/01 - FACHADA A_20240202162055410.webp',
  'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/01 - PERSPECTIVA ILUSTRADA DA FACHADA DIURNA_20250901155336858.webp',
  'https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/imoveis/01-FACHADA DIURNA-TORRE1C_20250905201152078.webp',
]

// Encode pra lidar com espaços nos nomes dos arquivos.
const POOL: string[] = RAW_URLS.map((u) => encodeURI(u))

function hashKey(key: string): number {
  let h = 0
  for (let i = 0; i < key.length; i++) {
    h = (h * 31 + key.charCodeAt(i)) | 0
  }
  return Math.abs(h)
}

/** Fachada genérica (estável) para um imóvel, dada uma chave (id/slug). */
export function abyaraImageFor(key: string): string {
  if (POOL.length === 0) return ''
  return POOL[hashKey(key) % POOL.length]
}

/** Pequena galeria (estável) para o detalhe — fachadas distintas do pool. */
export function abyaraGalleryFor(key: string, count = 4): string[] {
  if (POOL.length === 0) return []
  const start = hashKey(key) % POOL.length
  const n = Math.min(count, POOL.length)
  const out: string[] = []
  for (let i = 0; i < n; i++) {
    out.push(POOL[(start + i) % POOL.length])
  }
  return out
}
