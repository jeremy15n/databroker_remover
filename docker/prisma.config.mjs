// Runtime Prisma config for the Docker image. It has no imports, so the
// Prisma CLI in /opt/prisma-cli can load it without the app's node_modules.
// DATABASE_URL is always set (absolute) by the Dockerfile / docker-compose.yml.
const config = {
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: process.env.DATABASE_URL },
};

export default config;
