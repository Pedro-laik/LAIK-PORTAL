#!/usr/bin/env node
/**
 * Prova que um usuário do Atlas está REALMENTE preso a um banco só.
 *
 * POR QUE ISTO EXISTE
 *   O time externo (wegile) recebeu usuário com `readWrite@laik_portal_site`.
 *   A tela do Atlas diz que está escopado — mas tela é promessa, não prova. E o
 *   custo de estar errado é alto: o mesmo cluster hospeda `laik_crm`, com leads
 *   e conversas reais (dado pessoal).
 *
 *   Inspecionar o grant de fora não dá: o usuário administrativo do cluster não
 *   tem `viewUser`, e o `usersInfo` volta `AtlasError`. A única prova real é
 *   conectar COMO o usuário e ver o que ele consegue e o que é negado.
 *
 * O QUE ELE TESTA
 *   1. LÊ o banco permitido           -> tem que funcionar
 *   2. ESCREVE no banco permitido     -> tem que funcionar (e desfaz depois)
 *   3. LISTA os bancos do cluster     -> só pode aparecer o permitido
 *   4. LÊ `laik_crm`                  -> tem que ser NEGADO
 *   5. LÊ `laik_prontos`              -> tem que ser NEGADO
 *
 * USO
 *   URI="mongodb+srv://wegile_harjit:SENHA@laikbr.xxxx.mongodb.net/" \
 *     node scripts/verificar-acesso-escopado.mjs
 *
 * ENV
 *   URI       (obrigatória) conexão COM as credenciais do usuário testado
 *   DB_OK     (opcional) banco que ele PODE usar. Padrão `laik_portal_site`
 *   DB_PROIBIDOS (opcional) lista separada por vírgula.
 *                Padrão `laik_crm,laik_prontos,laik_sigavi_mirror`
 *
 * Sai com código 1 se qualquer expectativa falhar — dá pra usar em CI.
 */

import { execFileSync } from 'node:child_process'
import { MongoClient } from 'mongodb'

const URI = process.env.URI
const DB_OK = process.env.DB_OK || 'laik_portal_site'
const DB_PROIBIDOS = (
  process.env.DB_PROIBIDOS || 'laik_crm,laik_prontos,laik_sigavi_mirror'
)
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)

if (!URI) {
  console.error('Falta URI no ambiente (com usuário e senha do testado).')
  process.exit(1)
}

/**
 * `mongodb+srv://` -> `mongodb://` com os nós explícitos.
 * Nesta máquina o resolver do Node devolve `querySrv ECONNREFUSED` embora o do
 * sistema responda; resolvemos SRV/TXT pelo `nslookup` em vez de chumbar host.
 */
function srvParaDireto(uri) {
  const m = /^mongodb\+srv:\/\/([^@]+)@([^/?]+)(\/[^?]*)?(\?.*)?$/.exec(uri)
  if (!m) return uri
  const [, cred, host, path = '/', query = ''] = m
  const nsl = (tipo, nome) => {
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
      nsl('SRV', `_mongodb._tcp.${host}`).match(
        /[a-z0-9-]+\.[a-z0-9]+\.mongodb\.net/gi,
      ) || [],
    ),
  ].filter((h) => h.toLowerCase() !== host.toLowerCase())
  if (!nos.length) return uri
  const txt = (nsl('TXT', host).match(/"([^"]*replicaSet=[^"]*)"/) || [])[1]
  const opcoes = new URLSearchParams(txt || 'authSource=admin')
  opcoes.set('ssl', 'true')
  for (const [k, v] of new URLSearchParams(query.replace(/^\?/, ''))) {
    opcoes.set(k, v)
  }
  return `mongodb://${cred}@${nos.map((h) => `${h}:27017`).join(',')}${path}?${opcoes}`
}

const resultados = []
function registra(passou, titulo, detalhe) {
  resultados.push({ passou, titulo, detalhe })
  console.log(
    `  ${passou ? 'OK  ' : 'FALHA'}  ${titulo}${detalhe ? ` — ${detalhe}` : ''}`,
  )
}

/** Nome do usuário, sem nunca imprimir a senha. */
function usuarioDaUri(uri) {
  const m = /\/\/([^:]+):[^@]*@/.exec(uri)
  return m ? m[1] : '(usuário não identificado)'
}

async function main() {
  console.log(`Testando isolamento de: ${usuarioDaUri(URI)}`)
  console.log(`Banco permitido: ${DB_OK}`)
  console.log(`Devem ser negados: ${DB_PROIBIDOS.join(', ')}\n`)

  const c = new MongoClient(srvParaDireto(URI), {
    serverSelectionTimeoutMS: 20000,
  })
  await c.connect()

  try {
    // 1) lê o permitido
    try {
      const n = await c.db(DB_OK).collection('imoveis').countDocuments()
      registra(true, `lê ${DB_OK}`, `${n} docs em 'imoveis'`)
    } catch (e) {
      registra(false, `lê ${DB_OK}`, e.codeName || e.message.slice(0, 60))
    }

    // 2) escreve no permitido (e desfaz)
    try {
      const col = c.db(DB_OK).collection('_teste_permissao')
      const r = await col.insertOne({
        quando: new Date(),
        origem: 'verificação',
      })
      await col.deleteOne({ _id: r.insertedId })
      registra(true, `escreve em ${DB_OK}`, 'inseriu e apagou')
    } catch (e) {
      registra(
        false,
        `escreve em ${DB_OK}`,
        e.codeName || e.message.slice(0, 60),
      )
    }

    // 3) listagem de bancos não pode vazar os outros
    try {
      const { databases } = await c.db().admin().listDatabases()
      const nomes = databases.map((d) => d.name)
      const vazou = nomes.filter((n) => DB_PROIBIDOS.includes(n))
      registra(
        vazou.length === 0,
        'listagem de bancos não vaza os proibidos',
        vazou.length
          ? `VAZOU: ${vazou.join(', ')}`
          : `vê apenas: ${nomes.join(', ') || '(nada)'}`,
      )
    } catch (e) {
      // Negar o listDatabases também é um resultado aceitável.
      registra(true, 'listagem de bancos negada', e.codeName || 'sem permissão')
    }

    // 4/5) os proibidos têm que dar erro de autorização
    for (const db of DB_PROIBIDOS) {
      try {
        const n = await c.db(db).collection('leads').countDocuments()
        registra(
          false,
          `NÃO lê ${db}`,
          `conseguiu ler (${n} docs) — ISOLAMENTO FUROU`,
        )
      } catch (e) {
        const negado = /unauthorized|not authorized|AtlasError/i.test(
          `${e.codeName} ${e.message}`,
        )
        registra(negado, `NÃO lê ${db}`, e.codeName || 'negado')
      }
    }
  } finally {
    await c.close().catch(() => {})
  }

  const falhas = resultados.filter((r) => !r.passou)
  console.log(
    `\n${resultados.length - falhas.length}/${resultados.length} verificações passaram.`,
  )
  if (falhas.length) {
    console.log(
      'ISOLAMENTO NÃO ESTÁ CORRETO. Revise o papel do usuário no Atlas:',
    )
    console.log(
      '  readWrite restrito a ' + DB_OK + ', nunca readWriteAnyDatabase.',
    )
    process.exit(1)
  }
  console.log('Isolamento confirmado: o usuário só alcança ' + DB_OK + '.')
}

main().catch((e) => {
  console.error('FALHOU ao conectar:', e.message)
  process.exit(1)
})
