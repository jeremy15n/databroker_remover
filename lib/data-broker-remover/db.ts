import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../generated/prisma/client";
import { resolveDatabaseUrl } from "./database-url";

/**
 * True for SQLite "database is busy" failures (Prisma P1008 / SocketTimeout).
 * The web app and the scan worker are separate processes writing one SQLite file.
 * Prisma 7's SQLite adapter starts deferred transactions, and SQLite fails those
 * at once (no waiting) when two writers overlap. A busy transaction never
 * commits, so running it again is safe.
 */
export function isBusyError(e: unknown): boolean {
  const err = e as { code?: string; message?: string } | null;
  return err?.code === "P1008" || /SocketTimeout|SQLITE_BUSY|database is locked/i.test(err?.message ?? "");
}

const MAX_RETRIES = 8; // about 5 s of backoff in total

/** Runs fn again (with growing, jittered delays) while SQLite reports busy. */
export async function withBusyRetry<T>(fn: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (e) {
      if (attempt >= MAX_RETRIES || !isBusyError(e)) throw e;
      const delay = Math.min(1000, 20 * 2 ** attempt) * (0.5 + Math.random());
      await new Promise((r) => setTimeout(r, delay));
    }
  }
}

function createBaseClient(): PrismaClient {
  const adapter = new PrismaBetterSqlite3(
    // timeout: how long SQLite waits for a lock before giving up
    { url: resolveDatabaseUrl(), timeout: 15000 },
    // Prisma 6 stored DateTime as integer milliseconds: keep that format so
    // databases created before the Prisma 7 upgrade read and sort correctly
    { timestampFormat: "unixepoch-ms" },
  );
  return new PrismaClient({ adapter });
}

function createClient(base: PrismaClient) {
  return base.$extends({
    query: {
      $allOperations({ args, query }) {
        return withBusyRetry(() => query(args));
      },
    },
  });
}

type AppPrismaClient = ReturnType<typeof createClient>;

const globalForPrisma = globalThis as unknown as { prismaBase?: PrismaClient; prisma?: AppPrismaClient };

/**
 * The plain client, for batch $transaction([...]) calls: retrying one step of a
 * batch is not safe, so wrap the whole $transaction call in withBusyRetry instead.
 */
export const prismaBase = globalForPrisma.prismaBase ?? createBaseClient();

/** The client to use everywhere else: single operations retry when SQLite is busy. */
export const prisma = globalForPrisma.prisma ?? createClient(prismaBase);

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prismaBase = prismaBase;
  globalForPrisma.prisma = prisma;
}
