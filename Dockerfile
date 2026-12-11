ARG NUCLEI_VERSION=v3.11.1

FROM projectdiscovery/nuclei:${NUCLEI_VERSION} AS nuclei

FROM node:22-alpine AS deps
RUN apk add --no-cache openssl
WORKDIR /app
COPY package.json package-lock.json* ./
COPY prisma ./prisma/
RUN npm ci

FROM node:22-alpine AS builder
RUN apk add --no-cache openssl
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN mkdir -p public
RUN npx prisma generate
RUN npm run build
# Plain-JS builds of the scan worker and the broker-list seed (no tsx at runtime)
RUN npm run build:worker && npm run build:seed

FROM node:22-alpine AS runner
RUN apk add --no-cache openssl ca-certificates
WORKDIR /app
ENV NODE_ENV=production

# Prisma CLI (with all its dependencies) for running migrations at startup
RUN npm install -g prisma@6.19.3 && npm cache clean --force

# Nuclei binary from the official image (used by the scan worker)
COPY --from=nuclei /usr/local/bin/nuclei /usr/local/bin/nuclei

RUN addgroup --system --gid 1001 nodejs \
 && adduser --system --uid 1001 --ingroup nodejs --home /app/data/home nextjs \
 && mkdir -p /app/data/home && chown -R nextjs:nodejs /app/data

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma
COPY --from=builder /app/dist/worker.js ./worker.js

COPY docker-entrypoint.sh ./
# Strip Windows line endings in case the repo was cloned with autocrlf
RUN sed -i 's/\r$//' docker-entrypoint.sh && chmod +x docker-entrypoint.sh

USER nextjs
# Nuclei keeps its config and templates under $HOME, inside the data volume
ENV HOME=/app/data/home \
    PORT=3000 \
    HOSTNAME="0.0.0.0" \
    DATABASE_URL="file:/app/data/databroker.db"
EXPOSE 3000

ENTRYPOINT ["./docker-entrypoint.sh"]
CMD ["node", "server.js"]
