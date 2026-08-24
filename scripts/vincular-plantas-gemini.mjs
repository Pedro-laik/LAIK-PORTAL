/**
 * Vincula plantas às tipologias com Gemini, uma chamada por conjunto de plantas
 * do mesmo empreendimento. Por padrão é DRY-RUN; use --apply para persistir em
 * ABY-SITE.plantas_tipologias depois de revisar /tmp/plantas-tipologias.json.
 *
 * Exemplos:
 *   node scripts/vincular-plantas-gemini.mjs --project="Nurban Campo Belo"
 *   node scripts/vincular-plantas-gemini.mjs --apply
 */
import fs from 'node:fs'
import { MongoClient } from 'mongodb'
import sharp from 'sharp'

const DB = 'ABY-SITE'
const SOURCE_COLLECTION = 'imoveis'
const TARGET_COLLECTION = 'plantas_tipologias'
const DEFAULT_MODEL = 'gemini-3.1-pro-preview'
const MAX_IMAGES_PER_CALL = 24
const CONCURRENCY = 3

const apply = process.argv.includes('--apply')
const listOnly = process.argv.includes('--list')
const resume = process.argv.includes('--resume')
const projectArg = process.argv
  .find((arg) => arg.startsWith('--project='))
  ?.slice('--project='.length)
  .trim()
const REPORT_PATH = '/tmp/plantas-tipologias.json'

function readEnvFile(path) {
  const text = fs.readFileSync(path, 'utf8')
  const values = new Map()
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^([A-Z0-9_]+)=(.*)$/)
    if (!match) continue
    values.set(match[1], match[2].trim().replace(/^["']|["']$/g, ''))
  }
  return values
}

const localEnv = readEnvFile('.env.local')
const gabyEnv = readEnvFile(`${process.env.HOME}/.jarvis/chaves/gaby.env`)
const mongoUri = localEnv.get('MONGODB_URI')
const sdrUrl = localEnv.get('SDR_SEARCH_URL')?.replace(/\/$/, '')
const sdrKey = localEnv.get('SDR_SEARCH_API_KEY')
const geminiKey = gabyEnv.get('GEMINI_API_KEY')
const model = process.env.PLANTAS_GEMINI_MODEL || DEFAULT_MODEL

if (!mongoUri || !sdrUrl || !sdrKey || !geminiKey) {
  throw new Error('Faltam MONGODB_URI, SDR_SEARCH_*, ou GEMINI_API_KEY.')
}

const slug = (value) =>
  String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

const fold = (value) =>
  String(value || '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/�/g, '')
    .toLowerCase()

const parseFirstNumber = (value) => {
  const match = String(value || '').match(/\d+([.,]\d+)?/)
  return match ? Number(match[0].replace(',', '.')) : 0
}

const typologyLabel = (row, bedrooms) => {
  const label = String(row.disposicao || '').trim()
  if (label) return label
  if (bedrooms >= 1) return `${bedrooms} ${bedrooms === 1 ? 'dorm' : 'dorms'}`
  return 'Studio'
}

const typologyKey = (typology) =>
  [
    Number(typology.area || 0).toFixed(2),
    typology.bedrooms,
    typology.parking,
    slug(typology.label),
  ].join('|')

const normalizeText = (value) =>
  String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .trim()

const STOP = new Set([
  'de',
  'da',
  'do',
  'das',
  'dos',
  'e',
  'a',
  'o',
  'residencial',
  'residence',
  'offices',
  'office',
  'home',
  'ex',
  'edificio',
  'ed',
  'by',
  'the',
  'em',
])

const tokens = (value) =>
  fold(value)
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 2 && !STOP.has(token))

function isSubsequence(shorter, longer) {
  let index = 0
  for (const char of longer) {
    if (char === shorter[index]) index += 1
    if (index === shorter.length) return true
  }
  return index === shorter.length
}

function tokenMatch(left, right) {
  if (left === right) return true
  const [shorter, longer] =
    left.length <= right.length ? [left, right] : [right, left]
  return (
    shorter.length >= 3 &&
    shorter.length >= longer.length * 0.7 &&
    isSubsequence(shorter, longer)
  )
}

function projectMatches(expected, candidate) {
  const strict = expected.every((token) =>
    candidate.some((value) => tokenMatch(token, value)),
  )
  const fallback =
    candidate.length >= 2 &&
    candidate.every((token) =>
      expected.some((value) => tokenMatch(token, value)),
    )
  return { strict, fallback }
}

function tokenDistance(left, right) {
  const unmatchedLeft = left.filter(
    (token) => !right.some((value) => tokenMatch(token, value)),
  ).length
  const unmatchedRight = right.filter(
    (token) => !left.some((value) => tokenMatch(token, value)),
  ).length
  return unmatchedLeft + unmatchedRight
}

function isProjectOwnedBy(property, project, catalog) {
  const expected = tokens(property.name)
  const match = projectMatches(expected, project.tokens)
  if (!match.strict && !match.fallback) return false

  const currentDistance = tokenDistance(expected, project.tokens)
  return !catalog.some((candidate) => {
    if (candidate.propertyId === property.propertyId) return false
    const candidateTokens = tokens(candidate.name)
    const candidateMatch = projectMatches(candidateTokens, project.tokens)
    return (
      (candidateMatch.strict || candidateMatch.fallback) &&
      tokenDistance(candidateTokens, project.tokens) < currentDistance
    )
  })
}

function bestProject(property, projects, catalog) {
  const expected = tokens(property.name)
  if (!expected.length) return null

  const strict = projects
    .filter(
      (project) =>
        projectMatches(expected, project.tokens).strict &&
        isProjectOwnedBy(property, project, catalog),
    )
    .sort(
      (left, right) =>
        right.plants.length - left.plants.length ||
        Math.abs(left.tokens.length - expected.length) -
          Math.abs(right.tokens.length - expected.length),
    )[0]
  if (strict) return strict

  return (
    projects
      .filter(
        (project) =>
          projectMatches(expected, project.tokens).fallback &&
          isProjectOwnedBy(property, project, catalog),
      )
      .sort(
        (left, right) =>
          right.plants.length - left.plants.length ||
          right.tokens.length - left.tokens.length,
      )[0] ?? null
  )
}

const BAD_PLANT = /(logo|banner|whats|campanha|teaser|email|mkt|slide|obsolet)/

function isPlant(folder, filename) {
  const haystack = fold(`${folder} ${filename}`)
  return (
    !haystack.includes('�') &&
    /planta/.test(haystack) &&
    !/implanta/.test(haystack) &&
    !BAD_PLANT.test(haystack)
  )
}

function plantsFromDocument(document) {
  const found = []
  for (const folder of document.pastas || []) {
    for (const url of folder.imagens || []) {
      if (
        typeof url !== 'string' ||
        url.includes('%EF%BF%BD') ||
        url.includes('�')
      ) {
        continue
      }
      let filename
      try {
        filename = decodeURIComponent(url.split('/').pop() || '')
      } catch {
        filename = url.split('/').pop() || ''
      }
      if (isPlant(folder.pasta, filename)) found.push({ url, filename })
    }
  }
  found.sort((left, right) =>
    left.filename.localeCompare(right.filename, 'pt-BR'),
  )
  return [...new Map(found.map((plant) => [plant.url, plant])).values()]
}

function buildCatalog(rows) {
  const grouped = new Map()
  for (const row of rows) {
    const propertyId = slug(row.name)
    if (!propertyId) continue
    const bedrooms = Number(row.quartos || 0) || 0
    const typology = {
      label: typologyLabel(row, bedrooms),
      area: parseFirstNumber(row.metragem),
      bedrooms,
      parking: parseFirstNumber(row.vagas),
      price: String(row.preco || ''),
    }
    const dedupeKey = [
      typology.area,
      typology.bedrooms,
      typology.parking,
      typology.price,
    ].join('|')
    const current = grouped.get(propertyId) || {
      propertyId,
      name: String(row.name || ''),
      typologies: [],
      seen: new Set(),
    }
    if (!current.seen.has(dedupeKey)) {
      current.seen.add(dedupeKey)
      current.typologies.push(typology)
    }
    grouped.set(propertyId, current)
  }

  return [...grouped.values()]
    .map(({ seen: _seen, ...property }) => ({
      ...property,
      typologies: property.typologies
        .sort(
          (left, right) =>
            left.area - right.area || left.bedrooms - right.bedrooms,
        )
        .map((typology, index) => ({
          ...typology,
          id: `T${index + 1}`,
          key: typologyKey(typology),
        })),
    }))
    .filter((property) => property.typologies.length > 0)
}

async function fetchCatalog() {
  const response = await fetch(`${sdrUrl}/site/properties/search`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      Authorization: `Bearer ${sdrKey}`,
    },
    body: JSON.stringify({
      neighborhood: null,
      bedrooms: null,
      minBudget: null,
      maxBudget: null,
      page: 1,
      limit: 5000,
    }),
  })
  if (!response.ok) throw new Error(`SDR HTTP ${response.status}`)
  const payload = await response.json()
  const rows = Array.isArray(payload.data) ? payload.data : []
  const hasOrigin = rows.some((row) => String(row.origem || '').trim())
  return buildCatalog(
    hasOrigin
      ? rows.filter((row) => normalizeText(row.origem) === 'abyara')
      : rows,
  )
}

function chunks(values, size) {
  const result = []
  for (let index = 0; index < values.length; index += size) {
    result.push(values.slice(index, index + size))
  }
  return result
}

async function mapWithConcurrency(values, concurrency, worker) {
  const results = new Array(values.length)
  let nextIndex = 0
  const runners = Array.from(
    { length: Math.min(concurrency, values.length) },
    async () => {
      while (nextIndex < values.length) {
        const index = nextIndex
        nextIndex += 1
        results[index] = await worker(values[index])
      }
    },
  )
  await Promise.all(runners)
  return results.filter(Boolean)
}

async function downloadPlant(plant) {
  try {
    const response = await fetch(plant.url)
    if (!response.ok) return null
    const bytes = Buffer.from(await response.arrayBuffer())
    const optimized = await sharp(bytes)
      .flatten({ background: '#ffffff' })
      .resize({
        width: 2048,
        height: 2048,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer()
    return {
      ...plant,
      mime: 'image/jpeg',
      base64: optimized.toString('base64'),
    }
  } catch (error) {
    console.warn(`  imagem ignorada (${plant.filename}): ${error.message}`)
    return null
  }
}

async function askGemini(property, plants) {
  const parts = []
  plants.forEach((plant, index) => {
    parts.push({ text: `--- Planta ${index + 1} ---` })
    parts.push({
      inline_data: { mime_type: plant.mime, data: plant.base64 },
    })
  })
  parts.push({
    text: `As imagens acima pertencem a UM empreendimento, mas nem todas precisam ser planta de uma unidade.

Empreendimento: ${property.name}
Tipologias cadastradas:
${property.typologies
  .map(
    (typology) =>
      `- ${typology.id}: ${typology.label} · ${typology.area} m² · ${typology.bedrooms} dormitório(s) · ${typology.parking} vaga(s)`,
  )
  .join('\n')}

Para cada imagem, atribua uma tipologia somente quando houver evidência forte.
- Conte os dormitórios e compare o tamanho relativo entre as plantas.
- Implantação, pavimento inteiro, área comum e material de marketing não são unidades.
- Se duas tipologias forem ambíguas, retorne tipologia_id null e confiança baixa.
- Não invente metragem: ela geralmente não está escrita na imagem.

Responda somente JSON:
{"atribuicoes":[{"planta":1,"tipo":"unidade|implantacao|pavimento|area_comum|outro","tipologia_id":"T1|null","dormitorios_contados":1,"confianca":"alta|media|baixa","porque":"frase curta"}]}`,
  })

  const requestUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`
  const requestBody = JSON.stringify({
    contents: [{ parts }],
    generationConfig: {
      temperature: 0,
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'OBJECT',
        properties: {
          atribuicoes: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                planta: { type: 'INTEGER' },
                tipo: {
                  type: 'STRING',
                  enum: [
                    'unidade',
                    'implantacao',
                    'pavimento',
                    'area_comum',
                    'outro',
                  ],
                },
                tipologia_id: { type: 'STRING', nullable: true },
                dormitorios_contados: {
                  type: 'INTEGER',
                  nullable: true,
                },
                confianca: {
                  type: 'STRING',
                  enum: ['alta', 'media', 'baixa'],
                },
                porque: { type: 'STRING' },
              },
              required: [
                'planta',
                'tipo',
                'tipologia_id',
                'dormitorios_contados',
                'confianca',
                'porque',
              ],
            },
          },
        },
        required: ['atribuicoes'],
      },
      maxOutputTokens: 65536,
    },
  })
  const retryableStatuses = new Set([429, 500, 502, 503, 504])
  const retryDelays = [5_000, 15_000, 30_000]
  let response

  for (let attempt = 1; attempt <= retryDelays.length + 1; attempt += 1) {
    try {
      response = await fetch(requestUrl, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        signal: AbortSignal.timeout(10 * 60 * 1000),
        body: requestBody,
      })
    } catch (error) {
      if (attempt > retryDelays.length) throw error
      const delay = retryDelays[attempt - 1]
      console.warn(
        `  Gemini indisponível (${error.name || 'erro'}); nova tentativa em ${delay / 1000}s`,
      )
      await new Promise((resolve) => setTimeout(resolve, delay))
      continue
    }

    if (response.ok) break

    const responseText = await response.text()
    if (
      !retryableStatuses.has(response.status) ||
      attempt > retryDelays.length
    ) {
      throw new Error(
        `Gemini HTTP ${response.status}: ${responseText.slice(0, 200)}`,
      )
    }
    const delay = retryDelays[attempt - 1]
    console.warn(
      `  Gemini HTTP ${response.status}; nova tentativa em ${delay / 1000}s`,
    )
    await new Promise((resolve) => setTimeout(resolve, delay))
  }

  if (!response.ok) {
    throw new Error(
      `Gemini HTTP ${response.status}: ${(await response.text()).slice(0, 200)}`,
    )
  }
  const payload = await response.json()
  const text =
    payload.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || '')
      .join('') || ''
  try {
    return JSON.parse(text)
  } catch (error) {
    const path = `/tmp/plantas-gemini-invalid-${Date.now()}.txt`
    fs.writeFileSync(path, text)
    throw new Error(
      `JSON inválido do Gemini; resposta salva em ${path}: ${error.message}`,
    )
  }
}

function areaFromFilename(filename) {
  const match = filename.match(
    /(\d{2,3}(?:[.,]\d{1,2})?)\s*m(?:2|²)(?![a-z0-9])/i,
  )
  return match ? Number(match[1].replace(',', '.')) : null
}

function sanitizePreviousResult(result, catalog, projects) {
  const property = catalog.find(
    (candidate) => candidate.propertyId === result.propertyId,
  )
  if (!property || !Array.isArray(result.mappings)) return result

  const sourceProject = projects.find(
    (candidate) =>
      normalizeText(candidate.name) === normalizeText(result.sourceProject),
  )
  const sourceIsSafe =
    !sourceProject || isProjectOwnedBy(property, sourceProject, catalog)
  const mappings = sourceIsSafe
    ? result.mappings.filter((mapping) => {
        const filenameArea = areaFromFilename(mapping.filename || '')
        const typologyArea = Number(mapping.typology?.area)
        return (
          filenameArea === null ||
          !Number.isFinite(typologyArea) ||
          Math.abs(filenameArea - typologyArea) <= 1
        )
      })
    : []

  if (mappings.length !== result.mappings.length) {
    console.warn(
      `${property.name}: ${result.mappings.length - mappings.length} vínculo(s) antigos descartados na revalidação`,
    )
  }
  return { ...result, mappings }
}

function validateAssignments(property, plants, output) {
  const accepted = []
  const review = []
  const typologies = new Map(
    property.typologies.map((typology) => [typology.id, typology]),
  )

  for (const assignment of output.atribuicoes || []) {
    const plant = plants[Number(assignment.planta) - 1]
    const typology = typologies.get(assignment.tipologia_id)
    let rejectedReason = ''
    if (!plant) rejectedReason = 'planta_inexistente'
    else if (assignment.tipo !== 'unidade') rejectedReason = 'nao_e_unidade'
    else if (!typology) rejectedReason = 'sem_tipologia'
    else if (assignment.confianca !== 'alta')
      rejectedReason = 'confianca_insuficiente'
    else if (Number(assignment.dormitorios_contados) !== typology.bedrooms) {
      rejectedReason = 'dormitorios_divergentes'
    } else {
      const filenameArea = areaFromFilename(plant.filename)
      if (filenameArea !== null && Math.abs(filenameArea - typology.area) > 1) {
        rejectedReason = 'metragem_arquivo_divergente'
      }
    }

    const result = {
      plant: plant ? { url: plant.url, filename: plant.filename } : null,
      typologyId: assignment.tipologia_id || null,
      confidence: assignment.confianca || 'baixa',
      bedroomsCounted: assignment.dormitorios_contados ?? null,
      reason: String(assignment.porque || ''),
      status: rejectedReason || 'accepted',
    }
    review.push(result)
    if (!rejectedReason && plant && typology) {
      accepted.push({
        typologyKey: typology.key,
        typology: {
          label: typology.label,
          area: typology.area,
          bedrooms: typology.bedrooms,
          parking: typology.parking,
        },
        url: plant.url,
        filename: plant.filename,
        confidence: 'alta',
        source: 'gemini',
        bedroomsCounted: Number(assignment.dormitorios_contados),
        reason: String(assignment.porque || ''),
      })
    }
  }

  const uniqueMappings = new Map()
  for (const mapping of accepted) {
    if (!uniqueMappings.has(mapping.typologyKey)) {
      uniqueMappings.set(mapping.typologyKey, mapping)
    }
  }
  return { mappings: [...uniqueMappings.values()], review }
}

async function processProperty(property, project) {
  const downloaded = (
    await Promise.all(project.plants.map((plant) => downloadPlant(plant)))
  ).filter(Boolean)
  console.log(`  ${downloaded.length} imagens baixadas`)
  const reviews = []
  const mappings = []

  for (const group of chunks(downloaded, MAX_IMAGES_PER_CALL)) {
    console.log(`  enviando grupo de ${group.length} imagens ao Gemini`)
    const output = await askGemini(property, group)
    const validated = validateAssignments(property, group, output)
    mappings.push(...validated.mappings)
    reviews.push(...validated.review)
  }

  const uniqueMappings = new Map()
  for (const mapping of mappings) {
    if (!uniqueMappings.has(mapping.typologyKey)) {
      uniqueMappings.set(mapping.typologyKey, mapping)
    }
  }

  return {
    propertyId: property.propertyId,
    empreendimento: property.name,
    sourceProject: project.name,
    model,
    generatedAt: new Date().toISOString(),
    mappings: [...uniqueMappings.values()],
    review: reviews,
    totalPlants: downloaded.length,
  }
}

console.log(`Modo: ${apply ? 'APPLY' : 'DRY-RUN'} · modelo: ${model}`)
const client = new MongoClient(mongoUri)
await client.connect()
try {
  const [catalog, imageDocuments] = await Promise.all([
    fetchCatalog(),
    client.db(DB).collection(SOURCE_COLLECTION).find({}).toArray(),
  ])
  const projects = imageDocuments.map((document) => ({
    name: String(document.projeto || ''),
    tokens: tokens(document.projeto),
    plants: plantsFromDocument(document),
  }))

  const targets = catalog.filter((property) => {
    if (!projectArg) return true
    return normalizeText(property.name).includes(normalizeText(projectArg))
  })
  const reportResults =
    resume && fs.existsSync(REPORT_PATH)
      ? JSON.parse(fs.readFileSync(REPORT_PATH, 'utf8'))
      : []
  const storedResults = resume
    ? await client
        .db(DB)
        .collection(TARGET_COLLECTION)
        .find({}, { projection: { _id: 0 } })
        .toArray()
    : []
  const previousResults = [
    ...new Map(
      [...storedResults, ...reportResults].map((result) => [
        result.propertyId,
        result,
      ]),
    ).values(),
  ].map((result) => sanitizePreviousResult(result, catalog, projects))
  const completedIds = new Set(
    previousResults.map((result) => result.propertyId),
  )
  const checkpointResults = [...previousResults]
  const jobs = []
  for (const property of targets) {
    if (completedIds.has(property.propertyId)) {
      console.log(`${property.name}: já concluído no checkpoint`)
      continue
    }
    const project = bestProject(property, projects, catalog)
    if (!project?.plants.length) continue
    console.log(
      `${property.name}: ${property.typologies.length} tipologias · ${project.plants.length} plantas`,
    )
    if (listOnly) continue
    jobs.push({ property, project })
  }

  const results = listOnly
    ? []
    : await mapWithConcurrency(
        jobs,
        CONCURRENCY,
        async ({ property, project }) => {
          try {
            const result = await processProperty(property, project)
            checkpointResults.push(result)
            fs.writeFileSync(
              REPORT_PATH,
              JSON.stringify(checkpointResults, null, 2),
            )
            console.log(
              `${property.name}: ${result.mappings.length} vínculos aceitos`,
            )
            return result
          } catch (error) {
            console.error(`${property.name}: falhou: ${error.message}`)
            return null
          }
        },
      )

  const allResults = [...previousResults, ...results]
  if (!listOnly) {
    fs.writeFileSync(REPORT_PATH, JSON.stringify(allResults, null, 2))
  }

  if (apply && !listOnly) {
    const collection = client.db(DB).collection(TARGET_COLLECTION)
    for (const result of allResults) {
      await collection.updateOne(
        { propertyId: result.propertyId },
        { $set: result },
        { upsert: true },
      )
    }
  }

  const totalMappings = allResults.reduce(
    (total, result) => total + result.mappings.length,
    0,
  )
  console.log(
    `Concluído: ${allResults.length} empreendimentos · ${totalMappings} vínculos.`,
  )
  if (!listOnly) console.log(`Relatório: ${REPORT_PATH}`)
  if (!apply && !listOnly)
    console.log('Nada foi gravado. Revise e rode novamente com --apply.')
} finally {
  await client.close()
}
