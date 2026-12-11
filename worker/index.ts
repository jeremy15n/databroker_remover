// Scan worker: picks queued scans from the database and runs them one at a time.
// Runs as its own container (same image as the web app) so long scans never
// block the UI and a crash in a scanner doesn't take the site down.

import { prisma } from "../lib/data-broker-remover/db";
import { PROFILES, ProfileId } from "../lib/scanner/profiles";
import { checkOwnership, portOf } from "../lib/scanner/targets";
import { runNuclei, updateTemplates } from "../lib/scanner/nuclei";
import * as zap from "../lib/scanner/zap";

const POLL_MS = 3000;
const REQUIRE_VERIFICATION = process.env.REQUIRE_VERIFICATION !== "false";
const ZAP_SPIDER_MINUTES = Number(process.env.ZAP_SPIDER_MINUTES || 10);
const ZAP_ACTIVE_MINUTES = Number(process.env.ZAP_ACTIVE_MINUTES || 60);

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const log = (...a: unknown[]) => console.log(new Date().toISOString(), ...a);

class Cancelled extends Error {}

async function setPhase(scanId: number, phase: string) {
  await prisma.scan.update({ where: { id: scanId }, data: { phase } });
}

async function isCancelled(scanId: number): Promise<boolean> {
  const s = await prisma.scan.findUnique({ where: { id: scanId }, select: { status: true } });
  return !s || s.status === "cancelling";
}

/** Find a URL ZAP can crawl for a host-type target, if it serves HTTP at all. */
async function findWebUrl(kind: string, value: string): Promise<string | null> {
  const candidates = kind === "url" ? [value] : [`https://${value}`, `http://${value}`];
  for (const url of candidates) {
    try {
      await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(8000) });
      return url;
    } catch {
      /* try next */
    }
  }
  return null;
}

async function runScan(scanId: number) {
  const scan = await prisma.scan.findUniqueOrThrow({ where: { id: scanId }, include: { target: true } });
  const { target } = scan;
  const profile = PROFILES[scan.profile as ProfileId] ?? PROFILES.quick;
  log(`scan #${scanId}: ${profile.id} on ${target.value}`);

  // 1. Authorization: public targets must still prove ownership at scan time
  if (!target.verifiedAt) throw new Error("Target is not verified.");
  if (!target.isPrivate && REQUIRE_VERIFICATION) {
    await setPhase(scanId, "Re-checking ownership");
    const v = await checkOwnership(target.host, target.verifyToken, portOf(target.value, target.kind));
    if (!v.ok) {
      throw new Error(`Ownership check failed, so the scan was not run. Re-add the DNS record or file. (${v.detail})`);
    }
  }

  const seen = new Set<string>();
  const addFinding = async (engine: string, f: {
    severity: string; name: string; ruleId: string; location: string;
    description?: string; remediation?: string; references?: string; evidence?: string;
  }) => {
    const key = `${engine}|${f.ruleId}|${f.location}`;
    if (seen.has(key)) return;
    seen.add(key);
    await prisma.finding.create({
      data: {
        scanId, engine,
        severity: ["critical", "high", "medium", "low", "info"].includes(f.severity) ? f.severity : "info",
        name: f.name.slice(0, 300), ruleId: f.ruleId.slice(0, 200), location: f.location.slice(0, 1000),
        description: f.description?.slice(0, 5000), remediation: f.remediation?.slice(0, 5000),
        references: f.references?.slice(0, 3000), evidence: f.evidence?.slice(0, 3000),
      },
    });
  };

  // 2. Nuclei (make sure templates exist; refresh them once a day)
  await setPhase(scanId, "Nuclei: checking templates");
  if (!(await updateTemplates())) {
    throw new Error(
      "Nuclei templates aren't installed (the download from GitHub failed). Check the internet connection and `docker compose logs worker`, then try again.",
    );
  }
  await setPhase(scanId, "Checking the target responds");
  const webUrl = await findWebUrl(target.kind, target.value);
  if (target.kind === "url" && !webUrl) {
    throw new Error(`${target.value} did not respond. Check it is online and reachable from this computer.`);
  }

  await setPhase(scanId, "Nuclei: starting");
  const pending: Promise<void>[] = [];
  const run = runNuclei(
    target.value,
    profile.nucleiSeverities,
    (f) => pending.push(addFinding("nuclei", f)),
    (pct) => void setPhase(scanId, `Nuclei: ${Math.round(pct)}%`).catch(() => {}),
    webUrl !== null,
  );
  let cancelled = false;
  const watcher = setInterval(async () => {
    if (await isCancelled(scanId).catch(() => false)) {
      cancelled = true;
      run.kill();
    }
  }, 5000);
  const result = await run.done;
  clearInterval(watcher);
  await Promise.all(pending);
  if (cancelled) throw new Cancelled();
  if (result.exitCode !== 0) {
    log(`scan #${scanId}: nuclei exited ${result.exitCode}: ${result.stderrTail}`);
    if (result.exitCode === -1) throw new Error(`Nuclei could not run: ${result.stderrTail}`);
  }

  // 3. ZAP
  if (profile.zapSpider) {
    if (!webUrl) {
      log(`scan #${scanId}: no web server found, skipping ZAP`);
    } else if (!(await zap.waitForZap(60000))) {
      throw new Error("ZAP is not reachable. Check `docker compose logs zap`.");
    } else {
      await setPhase(scanId, "ZAP: crawling");
      await zap.newSession();
      await zap.accessUrl(webUrl).catch(() => {});
      const spiderId = await zap.startSpider(webUrl, ZAP_SPIDER_MINUTES);
      for (;;) {
        if (await isCancelled(scanId)) { await zap.stopAll(); throw new Cancelled(); }
        const pct = await zap.spiderStatus(spiderId);
        await setPhase(scanId, `ZAP: crawling ${pct}%`);
        if (pct >= 100) break;
        await sleep(5000);
      }

      const passiveDeadline = Date.now() + 10 * 60000;
      for (;;) {
        const left = await zap.passiveRecordsLeft();
        await setPhase(scanId, `ZAP: passive scan (${left} pages left)`);
        if (left === 0 || Date.now() > passiveDeadline) break;
        if (await isCancelled(scanId)) throw new Cancelled();
        await sleep(3000);
      }

      if (profile.zapActive) {
        const ascanId = await zap.startActiveScan(webUrl, ZAP_ACTIVE_MINUTES);
        for (;;) {
          if (await isCancelled(scanId)) { await zap.stopAll(); throw new Cancelled(); }
          const pct = await zap.activeScanStatus(ascanId);
          await setPhase(scanId, `ZAP: active scan ${pct}%`);
          if (pct >= 100) break;
          await sleep(5000);
        }
      }

      await setPhase(scanId, "ZAP: collecting results");
      const origin = new URL(webUrl).origin;
      const perRule = new Map<string, number>();
      for (const a of await zap.getAlerts(origin)) {
        const n = (perRule.get(a.pluginId) ?? 0) + 1;
        perRule.set(a.pluginId, n);
        if (n > 25) continue; // cap repeated instances of the same issue
        await addFinding("zap", {
          severity: zap.zapRiskToSeverity(a.risk),
          name: a.name,
          ruleId: `zap-${a.pluginId}`,
          location: a.param ? `${a.url} [${a.param}]` : a.url,
          description: a.description,
          remediation: a.solution,
          references: [a.reference, a.cweid && a.cweid !== "-1" ? `https://cwe.mitre.org/data/definitions/${a.cweid}.html` : ""]
            .filter(Boolean).join("\n"),
          evidence: [a.evidence, a.other].filter(Boolean).join("\n"),
        });
      }
    }
  }
}

async function main() {
  log("worker starting");
  // Anything left running by a previous container was interrupted
  await prisma.scan.updateMany({
    where: { status: { in: ["running", "cancelling"] } },
    data: { status: "failed", error: "Interrupted (the scanner restarted).", finishedAt: new Date(), phase: null },
  });

  log("updating nuclei templates...");
  log((await updateTemplates()) ? "templates ready" : "templates missing; will retry before the next scan");
  log("ready");

  for (;;) {
    const next = await prisma.scan.findFirst({ where: { status: "queued" }, orderBy: { id: "asc" } });
    if (!next) {
      await sleep(POLL_MS);
      continue;
    }
    // Claim it (another worker could exist)
    const claimed = await prisma.scan.updateMany({
      where: { id: next.id, status: "queued" },
      data: { status: "running", startedAt: new Date(), phase: "Starting" },
    });
    if (claimed.count === 0) continue;

    try {
      await runScan(next.id);
      await prisma.scan.update({
        where: { id: next.id },
        data: { status: "done", finishedAt: new Date(), phase: null },
      });
      log(`scan #${next.id}: done`);
    } catch (e) {
      const isCancel = e instanceof Cancelled;
      await prisma.scan.update({
        where: { id: next.id },
        data: {
          status: isCancel ? "cancelled" : "failed",
          error: isCancel ? null : (e as Error).message.slice(0, 2000),
          finishedAt: new Date(),
          phase: null,
        },
      });
      log(`scan #${next.id}: ${isCancel ? "cancelled" : `failed: ${(e as Error).message}`}`);
    }
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
