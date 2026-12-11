"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/data-broker-remover/db";
import { getProfile, hashEmail } from "@/lib/data-broker-remover/profile";
import {
  EVENT_LABELS,
  TargetKind,
  deleteScan,
  formatTarget,
  getScanEvents,
  getScanStatus,
  spiderfootAvailable,
  startPassiveScan,
  stopScan,
} from "@/lib/data-broker-remover/spiderfoot";

export async function deepSearchAvailable(): Promise<boolean> {
  return spiderfootAvailable();
}

/** The profile's user id, creating the row that scans hang off if needed. */
async function currentUserId(): Promise<{ userId: string; email: string } | null> {
  const profile = await getProfile();
  if (!profile) return null;
  const userId = hashEmail(profile.email);
  await prisma.user.upsert({ where: { id: userId }, update: {}, create: { id: userId, verified: true } });
  return { userId, email: profile.email };
}

const NO_PROFILE = "Fill in My info first.";

// ---------------------------------------------------------------------------
// Deep search (SpiderFoot, passive modules only)
// ---------------------------------------------------------------------------

export interface DeepSearchInput {
  name?: string;
  phone?: string;
  usernames?: string;
}

export async function startDeepSearch(
  input: DeepSearchInput,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const me = await currentUserId();
  if (!me) return { ok: false, error: NO_PROFILE };
  const { userId, email } = me;
  if (!(await spiderfootAvailable())) {
    return { ok: false, error: "The deep search service isn't running. Run the launcher again, or check `docker compose logs spiderfoot`." };
  }

  const targets: { kind: TargetKind; value: string }[] = [{ kind: "email", value: email }];
  if (input.name?.trim()) targets.push({ kind: "name", value: input.name });
  if (input.phone?.trim()) targets.push({ kind: "phone", value: input.phone });
  for (const u of (input.usernames ?? "").split(/[,\s]+/).filter(Boolean).slice(0, 5)) {
    targets.push({ kind: "username", value: u });
  }

  const formatted: { kind: TargetKind; target: string }[] = [];
  for (const t of targets) {
    const target = formatTarget(t.kind, t.value);
    if (!target) {
      const hint: Record<TargetKind, string> = {
        email: "a valid email address",
        name: "a first and last name",
        phone: "a phone number in international format, e.g. +15551234567",
        username: "a single word without spaces",
      };
      return { ok: false, error: `Please enter ${hint[t.kind]} for "${t.value}".` };
    }
    formatted.push({ kind: t.kind, target });
  }

  // Replace any previous searches for this user
  await clearDeepSearch();

  try {
    for (const f of formatted) {
      const sfScanId = await startPassiveScan(`exposure-${f.kind}`, f.target);
      await prisma.exposureScan.create({
        data: { userId, sfScanId, targetKind: f.kind },
      });
    }
  } catch (e) {
    console.error("SpiderFoot start failed:", e);
    return { ok: false, error: "Could not start the deep search. See the app logs for details." };
  }
  revalidatePath("/deep-search");
  return { ok: true };
}

export interface FindingGroup {
  type: string;
  label: string;
  priority: number;
  items: { data: string; source: string; module: string }[];
}

export interface DeepSearchResults {
  ok: true;
  scans: { kind: string; status: string }[];
  running: boolean;
  groups: FindingGroup[];
  matchedBrokers: { name: string; webFormUrl: string | null; hasEmail: boolean }[];
}

export async function getDeepSearchResults(): Promise<DeepSearchResults | { ok: false; error: string }> {
  const me = await currentUserId();
  if (!me) return { ok: false, error: NO_PROFILE };
  const { userId } = me;

  const scans = await prisma.exposureScan.findMany({
    where: { userId },
    orderBy: { id: "asc" },
  });
  if (scans.length === 0) {
    return { ok: true, scans: [], running: false, groups: [], matchedBrokers: [] };
  }

  const statuses: { kind: string; status: string }[] = [];
  const groups = new Map<string, FindingGroup>();
  const seen = new Set<string>();

  try {
    for (const s of scans) {
      const st = await getScanStatus(s.sfScanId);
      statuses.push({ kind: s.targetKind, status: st?.status ?? "UNKNOWN" });
      for (const ev of await getScanEvents(s.sfScanId)) {
        const meta = EVENT_LABELS[ev.type];
        if (meta && meta.priority >= 9) continue;
        const key = `${ev.type}|${ev.data}`;
        if (seen.has(key)) continue;
        seen.add(key);
        if (!groups.has(ev.type)) {
          groups.set(ev.type, {
            type: ev.type,
            label: meta?.label ?? ev.type.replace(/_/g, " ").toLowerCase(),
            priority: meta?.priority ?? 5,
            items: [],
          });
        }
        groups.get(ev.type)!.items.push({
          data: ev.data.slice(0, 1000),
          source: ev.source.slice(0, 300),
          module: ev.module,
        });
      }
    }
  } catch (e) {
    console.error("SpiderFoot results failed:", e);
    return { ok: false, error: "Could not read results from the deep search service." };
  }

  // Which known data brokers show up in the findings?
  const brokers = await prisma.broker.findMany({ where: { active: true } });
  const haystack = [...groups.values()]
    .flatMap((g) => g.items.map((i) => `${i.data} ${i.source}`))
    .join("\n")
    .toLowerCase();
  const matchedBrokers = brokers
    .map((b) => {
      const domains = new Set<string>();
      if (b.email) domains.add(b.email.split("@")[1]?.toLowerCase() ?? "");
      if (b.webFormUrl) {
        try {
          domains.add(new URL(b.webFormUrl).hostname.replace(/^www\./, "").toLowerCase());
        } catch {
          /* ignore */
        }
      }
      const hit = [...domains].some((d) => d && d.includes(".") && haystack.includes(d));
      return hit ? { name: b.name, webFormUrl: b.webFormUrl, hasEmail: Boolean(b.email) } : null;
    })
    .filter((b): b is NonNullable<typeof b> => b !== null);

  const running = statuses.some((s) =>
    ["CREATED", "STARTING", "STARTED", "RUNNING", "INITIALIZING"].includes(s.status),
  );

  return {
    ok: true,
    scans: statuses,
    running,
    groups: [...groups.values()].sort(
      (a, b) => a.priority - b.priority || b.items.length - a.items.length,
    ),
    matchedBrokers,
  };
}

export async function stopDeepSearch(): Promise<{ ok: boolean }> {
  const me = await currentUserId();
  if (!me) return { ok: false };
  const { userId } = me;
  const scans = await prisma.exposureScan.findMany({ where: { userId } });
  await Promise.all(scans.map((s) => stopScan(s.sfScanId)));
  return { ok: true };
}

/** Stops and deletes this user's searches, including the results stored in SpiderFoot. */
export async function clearDeepSearch(): Promise<{ ok: boolean }> {
  const me = await currentUserId();
  if (!me) return { ok: false };
  const { userId } = me;
  const scans = await prisma.exposureScan.findMany({ where: { userId } });
  for (const s of scans) {
    await stopScan(s.sfScanId);
    await deleteScan(s.sfScanId);
  }
  await prisma.exposureScan.deleteMany({ where: { userId } });
  return { ok: true };
}
