import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

/**
 * Cliente R2 (Cloudflare, API S3). Credenciais SÓ por env (nunca no código):
 *   R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET,
 *   R2_PUBLIC_BASE_URL (ex.: https://pub-xxxx.r2.dev — domínio público do bucket).
 * Sem essas vars, r2Configured() = false e o upload responde 503 (não quebra o build).
 */
const accountId = process.env.R2_ACCOUNT_ID
const accessKeyId = process.env.R2_ACCESS_KEY_ID
const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY
const bucket = process.env.R2_BUCKET
const publicBase = process.env.R2_PUBLIC_BASE_URL

export function r2Configured(): boolean {
  return Boolean(
    accountId && accessKeyId && secretAccessKey && bucket && publicBase,
  )
}

let client: S3Client | null = null
function getClient(): S3Client {
  if (!client) {
    client = new S3Client({
      region: 'auto',
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: accessKeyId as string,
        secretAccessKey: secretAccessKey as string,
      },
    })
  }
  return client
}

/** Sobe um objeto e devolve a URL pública. Lança se o R2 não estiver configurado. */
export async function uploadToR2(
  key: string,
  body: Uint8Array,
  contentType: string,
): Promise<string> {
  if (!r2Configured()) throw new Error('r2_not_configured')
  await getClient().send(
    new PutObjectCommand({
      Bucket: bucket as string,
      Key: key,
      Body: body,
      ContentType: contentType,
    }),
  )
  return `${(publicBase as string).replace(/\/$/, '')}/${key}`
}

/** URL pública final de uma key (mesma regra do uploadToR2). */
export function publicUrlFor(key: string): string {
  return `${(publicBase as string).replace(/\/$/, '')}/${key}`
}

/**
 * URL temporária que autoriza o NAVEGADOR a enviar o arquivo DIRETO pro R2
 * (HTTP PUT), sem passar pelo nosso servidor.
 *
 * Por que existe (e por que vídeo não usa o uploadToR2 acima): o upload de foto
 * passa pelo Next, que carrega o arquivo inteiro em memória. Serve pra 10MB, mas
 * o Cloud Run recusa request acima de ~32MB e a instância tem 1Gi de RAM — dois
 * vídeos simultâneos derrubariam o serviço. Aqui o servidor só ASSINA; os bytes
 * vão do navegador direto pro bucket.
 *
 * O `contentType` entra na assinatura: o navegador é obrigado a enviar o mesmo
 * Content-Type, senão o R2 recusa. Isso impede que a URL assinada pra um mp4
 * seja usada pra subir outra coisa.
 */
export async function presignPutUrl(
  key: string,
  contentType: string,
  expiresInSeconds = 900,
): Promise<string> {
  if (!r2Configured()) throw new Error('r2_not_configured')
  return getSignedUrl(
    getClient(),
    new PutObjectCommand({
      Bucket: bucket as string,
      Key: key,
      ContentType: contentType,
    }),
    { expiresIn: expiresInSeconds },
  )
}
