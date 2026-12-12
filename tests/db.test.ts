import path from "path";
import { describe, expect, it, vi } from "vitest";
import { resolveDatabaseUrl } from "@/lib/data-broker-remover/database-url";
import { isBusyError, withBusyRetry } from "@/lib/data-broker-remover/db";

describe("resolveDatabaseUrl", () => {
  const root = path.resolve("/project");

  it("resolves relative SQLite paths against prisma/ like Prisma 6 did", () => {
    expect(resolveDatabaseUrl("file:./data/databroker.db", root)).toBe(`file:${path.join(root, "prisma", "data", "databroker.db")}`);
  });

  it("uses the default database when unset", () => {
    // An explicit undefined still triggers the process.env default, so clear it (CI sets DATABASE_URL)
    vi.stubEnv("DATABASE_URL", "");
    expect(resolveDatabaseUrl(undefined, root)).toBe(`file:${path.join(root, "prisma", "data", "databroker.db")}`);
    expect(resolveDatabaseUrl("  ", root)).toBe(`file:${path.join(root, "prisma", "data", "databroker.db")}`);
    vi.unstubAllEnvs();
  });

  it("leaves absolute paths, Windows paths and :memory: alone", () => {
    expect(resolveDatabaseUrl("file:/app/data/databroker.db", root)).toBe("file:/app/data/databroker.db");
    expect(resolveDatabaseUrl("file:C:/data/x.db", root)).toBe("file:C:/data/x.db");
    expect(resolveDatabaseUrl("file::memory:", root)).toBe("file::memory:");
  });
});

describe("busy retry", () => {
  const busy = () => Object.assign(new Error("Operation has timed out"), { code: "P1008" });

  it("recognizes SQLite busy errors only", () => {
    expect(isBusyError(busy())).toBe(true);
    expect(isBusyError(new Error("SQLITE_BUSY: database is locked"))).toBe(true);
    expect(isBusyError(Object.assign(new Error("Unique constraint failed"), { code: "P2002" }))).toBe(false);
    expect(isBusyError(null)).toBe(false);
  });

  it("retries busy failures until the operation succeeds", async () => {
    const fn = vi.fn().mockRejectedValueOnce(busy()).mockRejectedValueOnce(busy()).mockResolvedValue("ok");
    await expect(withBusyRetry(fn)).resolves.toBe("ok");
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it("does not retry other errors", async () => {
    const err = Object.assign(new Error("Unique constraint failed"), { code: "P2002" });
    const fn = vi.fn().mockRejectedValue(err);
    await expect(withBusyRetry(fn)).rejects.toBe(err);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("gives up after the retry limit", async () => {
    vi.useFakeTimers();
    const fn = vi.fn().mockRejectedValue(busy());
    const p = withBusyRetry(fn);
    const assertion = expect(p).rejects.toMatchObject({ code: "P1008" });
    await vi.runAllTimersAsync();
    await assertion;
    expect(fn).toHaveBeenCalledTimes(9);
    vi.useRealTimers();
  });
});
