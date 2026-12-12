import path from "path";

const DEFAULT_URL = "file:./data/databroker.db";

/**
 * The SQLite URL Prisma should use. Prisma 6 resolved a relative "file:./x.db"
 * against the prisma/ folder; Prisma 7's driver adapter resolves it against the
 * current directory. Resolving here keeps every entry point (app, worker, seed,
 * CLI) on the same file. Absolute paths (as in Docker) are left alone.
 */
export function resolveDatabaseUrl(
  raw: string | undefined = process.env.DATABASE_URL,
  projectRoot: string = process.cwd(),
): string {
  const url = (raw ?? "").trim() || DEFAULT_URL;
  if (!url.startsWith("file:")) return url;
  const file = url.slice("file:".length);
  if (path.isAbsolute(file) || /^[a-z]:[\\/]/i.test(file) || file === ":memory:") return url;
  return `file:${path.resolve(projectRoot, "prisma", file)}`;
}
