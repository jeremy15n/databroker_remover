import { config as loadEnv } from "dotenv";
import { defineConfig } from "prisma/config";
import { resolveDatabaseUrl } from "./lib/data-broker-remover/database-url";

// Prisma 7 no longer loads .env files: read them the way Next.js does (.env.local wins)
loadEnv({ path: [".env.local", ".env"], quiet: true });

// Connection and seed settings live here in Prisma 7 (not schema.prisma or
// package.json). The Docker image uses docker/prisma.config.mjs instead.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: resolveDatabaseUrl(),
  },
});
