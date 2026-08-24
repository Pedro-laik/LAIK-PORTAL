#!/usr/bin/env node
/**
 * Copia o catálogo do site (banco da Abyara) para um banco PRÓPRIO no cluster
 * da Laik, para servir de sandbox.
 *
 * POR QUE ISTO EXISTE
 *   O time externo (wegile) precisa de acesso ao banco do portal sem poder
 *   quebrar a produção. A origem — `ABY-SITE`, no cluster da Abyara — é o que
 *   alimenta o site que está no ar. O destino é um banco NOVO no cluster da
 *   Laik (`laik_portal_site` por padrão), onde eles recebem um usuário do Atlas
 *   com `readWrite` restrito a ESSE banco.
 *
 *   O cluster da Laik também hospeda `laik_crm` (leads e conversas reais, com
 *   dado pessoal). Por isso o usuário deles NÃO pode ser `readWriteAnyDatabase`:
 *   tem que ser escopado ao banco de destino, senão a "sandbox" dá acesso a PII.
 *
 * SEGURANÇA DESTE SCRIPT
 *   - A ORIGEM é aberta somente para leitura; nada aqui escreve nela.
 *   - Roda em DRY-RUN por padrão. Só grava com `--apply`.
 *   - Recusa-se a gravar numa coleção de destino que já tenha documento,
 *     a não ser com `--force` (que apaga a coleção antes de recopiar).
 *   - Nenhuma credencial mora neste arquivo: as duas URIs vêm do ambiente.
 *
 * AS FOTOS NÃO SÃO COPIADAS — nem precisam. Elas vivem no Cloudflare R2, e o
 * Mongo guarda só a URL pública. Copiando os documentos, as imagens continuam
 * carregando, e o time externo não tem como corromper os arquivos.
 *
 * USO
 *   SOURCE_URI=... DEST_URI=... node scripts/copiar-catalogo-para-laik.mjs
 *   SOURCE_URI=... DEST_URI=... node scripts/copiar-catalogo-para-laik.mjs --apply
 *
 * ENV
 *   SOURCE_URI  (obrigatória) conexão do cluster da Abyara
 *   DEST_URI    (obrigatória) conexão do cluster da Laik
 *   SOURCE_DB   (opcional) padrão `ABY-SITE`
 *   DEST_DB     (opcional) padrão `laik_portal_site`
 *   ONLY        (opcional) lista de coleções separadas por vírgula
 */

import { execFileSync } from 'node:child_process'
import { MongoClient } from 'mongodb'

const SOURCE_URI = process.env.SOURCE_URI
const DEST_URI = process.env.DEST_URI
const SOURCE_DB = process.env.SOURCE_DB || 'ABY-SITE'
const DEST_DB = process.env.DEST_DB || 'laik_portal_site'
const ONLY = (process.env.ONLY || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)

const APPLY = process.argv.includes('--apply')
const FORCE = process.argv.includes('--force')
const LOTE = 500

if (!SOURCE_URI || !DEST_URI) {
  console.error(
    'Faltam SOURCE_URI e/ou DEST_URI no ambiente. Nada foi feito.\n' +
      'Leia as duas do Cloud Run em vez de digitar a senha (ela não deve\n' +
      'aparecer em histórico de shell nem em arquivo).',
  )
  process.exit(1)
}

/**
 * Converte `mongodb+srv://` em `mongodb://` com os nós explícitos.
 *
 * Existe porque nesta máquina o resolver DNS do Node (c-ares) devolve
 * `querySrv ECONNREFUSED`, embora o resolver do sistema responda normalmente e
 * a porta 27017 esteja acessível. Em vez de chumbar os hostnames do cluster
 * (que mudam), consultamos SRV e TXT pelo `nslookup` e remontamos a URI.
 */
function srvParaDireto(uri) {
  const m = /^mongodb\+srv:\/\/([^@]+)@([^/?]+)(\/[^?]*)?(\?.*)?$/.exec(uri)
  if (!m) return uri
  const [, cred, host, path = '/', query = ''] = m

  const nslookup = (tipo, nome) => {
    try {
      return execFileSync('nslookup', [`-type=${tipo}`, nome], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      })
    } catch {
      return ''
    }
  }

  const nos = [
    ...new Set(
      nslookup('SRV', `_mongodb._tcp.${host}`).match(
        /[a-z0-9-]+\.[a-z0-9]+\.mongodb\.net/gi,
      ) || [],
    ),
  ].filter((h) => h.toLowerCase() !== host.toLowerCase())
  if (!nos.length) return uri

  // TXT traz as opções do cluster (authSource, replicaSet).
  const txt = (nslookup('TXT', host).match(/"([^"]*replicaSet=[^"]*)"/) ||
    [])[1]
  const opcoes = new URLSearchParams(txt || 'authSource=admin')
  opcoes.set('ssl', 'true')
  for (const [k, v] of new URLSearchParams(query.replace(/^\?/, ''))) {
    opcoes.set(k, v)
  }

  return `mongodb://${cred}@${nos.map((h) => `${h}:27017`).join(',')}${path}?${opcoes}`
}

/** Mostra host + banco sem nunca imprimir usuário ou senha. */
function resumoConexao(uri) {
  const m = /mongodb(?:\+srv)?:\/\/[^@]*@([^/?]+)/.exec(uri)
  return m ? m[1] : '(host não identificado)'
}

async function main() {
  console.log(APPLY ? '== APLICANDO ==' : '== DRY-RUN (nada será gravado) ==')
  console.log(`origem : ${resumoConexao(SOURCE_URI)} / ${SOURCE_DB}`)
  console.log(`destino: ${resumoConexao(DEST_URI)} / ${DEST_DB}\n`)

  const src = new MongoClient(srvParaDireto(SOURCE_URI), {
    serverSelectionTimeoutMS: 20000,
  })
  const dst = new MongoClient(srvParaDireto(DEST_URI), {
    serverSelectionTimeoutMS: 20000,
  })
  await src.connect()
  await dst.connect()

  try {
    const srcDb = src.db(SOURCE_DB)
    const dstDb = dst.db(DEST_DB)

    const todas = (await srcDb.listCollections().toArray())
      .map((c) => c.name)
      .filter((n) => !n.startsWith('system.'))
      .sort()

    const alvo = ONLY.length ? todas.filter((n) => ONLY.includes(n)) : todas
    if (ONLY.length) {
      const faltando = ONLY.filter((n) => !todas.includes(n))
      if (faltando.length) {
        console.log(`AVISO: não existem na origem: ${faltando.join(', ')}\n`)
      }
    }

    let totalLido = 0
    let totalGravado = 0
    const pulados = []

    for (const nome of alvo) {
      const origem = srcDb.collection(nome)
      const destino = dstDb.collection(nome)
      const nOrigem = await origem.countDocuments()
      const nDestino = await destino.countDocuments().catch(() => 0)
      totalLido += nOrigem

      if (nDestino > 0 && !FORCE) {
        pulados.push(`${nome} (destino já tem ${nDestino} docs)`)
        console.log(
          `  PULADA  ${nome.padEnd(28)} origem=${nOrigem} destino=${nDestino} — use --force para recopiar`,
        )
        continue
      }

      if (!APPLY) {
        console.log(
          `  copiaria ${nome.padEnd(28)} ${nOrigem} docs${nDestino > 0 ? ` (apagando ${nDestino} do destino)` : ''}`,
        )
        continue
      }

      if (nDestino > 0 && FORCE) {
        await destino.deleteMany({})
      }

      let gravados = 0
      const cursor = origem.find({})
      let buffer = []
      for await (const doc of cursor) {
        buffer.push(doc)
        if (buffer.length >= LOTE) {
          await destino.insertMany(buffer, { ordered: false })
          gravados += buffer.length
          buffer = []
        }
      }
      if (buffer.length) {
        await destino.insertMany(buffer, { ordered: false })
        gravados += buffer.length
      }

      const conferencia = await destino.countDocuments()
      const ok = conferencia === nOrigem ? 'ok' : `DIVERGENTE (${conferencia})`
      console.log(`  copiada ${nome.padEnd(28)} ${gravados} docs -> ${ok}`)
      totalGravado += gravados
    }

    console.log(
      `\nColeções na origem: ${todas.length} | consideradas: ${alvo.length}` +
        ` | docs na origem: ${totalLido}` +
        (APPLY ? ` | gravados: ${totalGravado}` : ''),
    )
    if (pulados.length) {
      console.log(`Puladas (${pulados.length}): ${pulados.join('; ')}`)
    }
    if (!APPLY) {
      console.log('\nNada foi gravado. Rode de novo com --apply para valer.')
    } else {
      console.log(
        '\nPRÓXIMO PASSO (no Atlas, à mão): criar o Database User do time' +
          ` externo com readWrite restrito APENAS a "${DEST_DB}"` +
          ' (Database Access -> Add New Database User -> Specific Privileges).' +
          ' Nunca readWriteAnyDatabase: o cluster também tem laik_crm, com PII.',
      )
    }
  } finally {
    await src.close().catch(() => {})
    await dst.close().catch(() => {})
  }
}

main().catch((e) => {
  console.error('FALHOU:', e.message)
  process.exit(1)
})
