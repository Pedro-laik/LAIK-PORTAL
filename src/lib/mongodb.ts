import { MongoClient } from 'mongodb'

declare global {
  // biome-ignore lint/style/noVar: needed for module-level caching in dev
  var _mongoClientPromise: Promise<MongoClient> | undefined
}

/**
 * Conexão LAZY com o Mongo (banco `ABY-SITE`, fotos reais no R2).
 *
 * Sem `MONGODB_URI` a função REJEITA (não dá `throw` no import do módulo). Os
 * callers (`AbyaraImageGateway` / `AbyaraPropertyGateway`) já fazem
 * `.catch(() => [])` e caem no **pool de fachadas** — então o site sobe e
 * funciona mesmo sem o Mongo configurado (ex.: deploy de demo). Com a URI
 * setada, o comportamento é idêntico ao anterior (fotos reais por imóvel).
 *
 * O client precisa ser cacheado também em produção: em Next/Cloud Run cada rota
 * que chama `new MongoClient()` cria um pool novo, o que dispara alertas do Atlas
 * de "Connections % of configured limit above 80".
 */
export function getMongoClient(): Promise<MongoClient> {
  const uri = process.env.MONGODB_URI
  if (!uri) {
    return Promise.reject(new Error('MONGODB_URI not set'))
  }

  if (!global._mongoClientPromise) {
    const connectPromise = new MongoClient(uri, {
      maxPoolSize: 5,
      minPoolSize: 0,
      maxIdleTimeMS: 30_000,
      serverSelectionTimeoutMS: 5_000,
    })
      .connect()
      .catch((error) => {
        if (global._mongoClientPromise === connectPromise) {
          global._mongoClientPromise = undefined
        }
        throw error
      })

    global._mongoClientPromise = connectPromise
  }

  return global._mongoClientPromise
}

/**
 * Banco do site. Era a string `'ABY-SITE'` repetida em 12 arquivos, o que
 * amarrava o portal ao banco da Abyara: apontar um tenant para OUTRO cluster
 * exigia editar código. Agora sai de `MONGODB_DB`, com o valor antigo como
 * padrão para não mudar o comportamento de quem não setar a env.
 *
 * As coleções são as mesmas em qualquer banco (bairros, config, conteudo,
 * imoveis, empreendimentos_site, plantas_tipologias, catalogo_imoveis_prontos).
 */
export const MONGO_DB = process.env.MONGODB_DB || 'ABY-SITE'
