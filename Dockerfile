# Next.js 16 (standalone) — imagem enxuta p/ Cloud Run.
# Build: NEXT_PUBLIC_* precisa existir em BUILD time (vai no bundle do client).
# Runtime: segredos server-side (SDR_SEARCH_*, MONGODB_URI) entram via env do Cloud Run.

FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Tenant é build-time (NEXT_PUBLIC). Default laik: este repo É o portal Laik.
# O cloudbuild.laik.yaml passa --build-arg explícito de qualquer forma.
ARG NEXT_PUBLIC_TENANT=laik
ENV NEXT_PUBLIC_TENANT=$NEXT_PUBLIC_TENANT
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
RUN addgroup -g 1001 -S nodejs && adduser -S nextjs -u 1001
# Standalone: server.js + node_modules mínimos + assets.
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
USER nextjs
# Cloud Run injeta PORT (default 8080); o server.js do Next respeita PORT/HOSTNAME.
ENV PORT=8080
ENV HOSTNAME=0.0.0.0
EXPOSE 8080
CMD ["node", "server.js"]
