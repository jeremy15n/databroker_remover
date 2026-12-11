#!/bin/sh
set -e

if [ "$1" = "node" ] && [ "$2" = "server.js" ]; then
  # Web container: owns the database schema and the broker list
  echo "Running database migrations..."
  prisma migrate deploy --schema prisma/schema.prisma
  echo "Loading broker list..."
  node prisma/seed.js
else
  # Worker: wait until the web container has migrated the database
  echo "Waiting for the database schema..."
  for i in $(seq 1 90); do
    prisma migrate status --schema prisma/schema.prisma >/dev/null 2>&1 && break
    sleep 2
  done
fi

exec "$@"
