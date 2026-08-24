#!/usr/bin/env node
/**
 * Configura o CORS do bucket R2 — necessário pro upload de vídeo funcionar.
 *
 * POR QUE PRECISA: o vídeo é enviado pelo NAVEGADOR direto pro R2 (URL assinada
 * por /api/painel/video), sem passar pelo nosso servidor. Sem CORS liberando o
 * PUT vindo da origem do site, o navegador bloqueia o upload antes de sair.
 * (O upload de FOTO não precisa disso: ele passa pelo servidor.)
 *
 * IDEMPOTENTE: sobrescreve a regra inteira toda vez. Rodar de novo não duplica.
 *
 * USO (as credenciais R2 vêm do ambiente — nunca hardcode):
 *   R2_ACCOUNT_ID=... R2_ACCESS_KEY_ID=... R2_SECRET_ACCESS_KEY=... R2_BUCKET=... \
 *     node scripts/setup-r2-cors.mjs
 *
 * Pra extrair as credenciais do serviço já deployado (não precisa saber os valores):
 *   gcloud run services describe lya-portal-prontos --region southamerica-east1 \
 *     --project laik-staging --format=json
 */

import { GetBucketCorsCommand, PutBucketCorsCommand, S3Client } from '@aws-sdk/client-s3'

const required = ['R2_ACCOUNT_ID', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'R2_BUCKET']
const missing = required.filter((k) => !process.env[k])
if (missing.length) {
  console.error('Faltando env:', missing.join(', '))
  process.exit(1)
}

// Origens autorizadas a subir. Inclui os hosts do Cloud Run (staging) e os
// domínios finais. localhost fica pro desenvolvimento do painel.
const ALLOWED_ORIGINS = [
  'https://lya-portal-prontos-324285354612.southamerica-east1.run.app',
  'https://lya-portal-abyara-324285354612.southamerica-east1.run.app',
  'https://lya-portal-abyara-6gzmgjrcta-rj.a.run.app',
  'https://prontos.abyara.com.br',
  'https://www.abyara.com.br',
  'http://localhost:3000',
]

const s3 = new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  },
})

const Bucket = process.env.R2_BUCKET

const rules = [
  {
    // PUT = o upload assinado. GET/HEAD = o site lendo o vídeo depois.
    AllowedMethods: ['PUT', 'GET', 'HEAD'],
    AllowedOrigins: ALLOWED_ORIGINS,
    // O navegador manda Content-Type no PUT assinado; sem liberar, o preflight falha.
    AllowedHeaders: ['content-type'],
    ExposeHeaders: ['ETag'],
    MaxAgeSeconds: 3600,
  },
]

async function main() {
  console.log('Bucket:', Bucket)
  console.log('Origens liberadas:', ALLOWED_ORIGINS.length)

  await s3.send(new PutBucketCorsCommand({ Bucket, CORSConfiguration: { CORSRules: rules } }))
  console.log('CORS aplicado.')

  // Relê pra confirmar que gravou (não confiar no "sem erro").
  const check = await s3.send(new GetBucketCorsCommand({ Bucket }))
  const applied = check.CORSRules?.[0]
  console.log('Confirmado no bucket:')
  console.log('  métodos:', applied?.AllowedMethods?.join(', '))
  console.log('  origens:', applied?.AllowedOrigins?.length)
}

main().catch((e) => {
  console.error('FALHOU:', e?.name || '', String(e?.message || e).slice(0, 300))
  process.exit(1)
})
