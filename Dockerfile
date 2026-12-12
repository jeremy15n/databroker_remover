ARG NUCLEI_VERSION=v3.11.1

FROM projectdiscovery/nuclei:${NUCLEI_VERSION} AS nuclei

FROM node:22-alpine AS deps
# Build tools in case no prebuilt better-sqlite3 binary matches this platform
RUN apk add --no-cache openssl python3 make g++
WORKDIR /app
COPY package.json package-lock.json* prisma.config.ts ./
COPY prisma ./prisma/
COPY lib/data-broker-remover/database-url.ts ./lib/data-broker-remover/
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

# Prisma CLI for running migrations at startup, installed from its own lockfile
# (docker/prisma-cli) so it gets the same pinned, patched dependencies as the app
COPY docker/prisma-cli /opt/prisma-cli
RUN apk add --no-cache --virtual .build python3 make g++ \
 && cd /opt/prisma-cli && npm ci --omit=dev && npm cache clean --force \
 && ln -s /opt/prisma-cli/node_modules/.bin/prisma /usr/local/bin/prisma \
 && apk del .build

# Nuclei binary from the official image (used by the scan worker)
COPY --from=nuclei /usr/local/bin/nuclei /usr/local/bin/nuclei

RUN addgroup --system --gid 1001 nodejs \
 && adduser --system --uid 1001 --ingroup nodejs --home /app/data/home nextjs \
 && mkdir -p /app/data/home && chown -R nextjs:nodejs /app/data

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder /app/prisma ./prisma
# Import-free Prisma 7 config for the global CLI (migrate deploy / status)
COPY docker/prisma.config.mjs ./prisma.config.mjs
# The Prisma Client is bundled into server.js, worker.js and seed.js; the native
# SQLite driver they load (better-sqlite3) is in the standalone node_modules.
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
