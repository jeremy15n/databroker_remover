// Minimal client for SpiderFoot's web API (https://github.com/smicallef/spiderfoot).
// Scans always use the "Passive" use case: modules that only query public
// sources and never touch the target's own systems.

const BASE = (process.env.SPIDERFOOT_URL || "http://spiderfoot:5001").replace(/\/$/, "");

export type TargetKind = "email" | "name" | "phone" | "username";

export interface SfStatus {
  status: string; // STARTING, STARTED, RUNNING, FINISHED, ABORTED, ERROR-FAILED ...
  started: string;
  ended: string;
}

export interface SfEvent {
  type: string;
  data: string;
  source: string;
  module: string;
  lastSeen: string;
}

async function sf(path: string, init?: RequestInit, timeoutMs = 15000) {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    cache: "no-store",
    signal: AbortSignal.timeout(timeoutMs),
    headers: { Accept: "application/json", ...(init?.headers ?? {}) },
  });
  if (!res.ok) throw new Error(`SpiderFoot returned ${res.status}`);
  return res.json();
}

export async function spiderfootAvailable(): Promise<boolean> {
  try {
    const r = await sf("/ping", undefined, 2000);
    return Array.isArray(r) && r[0] === "SUCCESS";
  } catch {
    return false;
  }
}

/** Formats a target the way SpiderFoot detects its type. Returns null if invalid. */
export function formatTarget(kind: TargetKind, value: string): string | null {
  const v = value.trim().replace(/"/g, "");
  if (!v) return null;
  switch (kind) {
    case "email":
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? v : null;
    case "phone": {
      let digits = v.replace(/[^\d+]/g, "");
      if (/^\d{10}$/.test(digits)) digits = `+1${digits}`; // assume a US number
      else if (/^1\d{10}$/.test(digits)) digits = `+${digits}`;
      return /^\+\d{7,15}$/.test(digits) ? digits : null;
    }
    case "name":
      // Two or more words, quoted, is SpiderFoot's HUMAN_NAME
      return /\S+\s+\S+/.test(v) ? `"${v.replace(/\s+/g, " ")}"` : null;
    case "username":
      // One word, quoted, is SpiderFoot's USERNAME
      return /^\S{2,64}$/.test(v) ? `"${v}"` : null;
  }
}

export async function startPassiveScan(name: string, target: string): Promise<string> {
  const body = new URLSearchParams({
    scanname: name,
    scantarget: target,
    modulelist: "",
    typelist: "",
    usecase: "Passive",
  });
  const r = await sf("/startscan", {
    method: "POST",
    body,
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
  }, 60000);
  if (!Array.isArray(r) || r[0] !== "SUCCESS") {
    throw new Error(Array.isArray(r) ? String(r[1]) : "Could not start the search");
  }
  return String(r[1]);
}

export async function getScanStatus(id: string): Promise<SfStatus | null> {
  const r = await sf(`/scanstatus?id=${encodeURIComponent(id)}`);
  if (!Array.isArray(r) || r.length < 6) return null;
  return { status: String(r[5]), started: String(r[3]), ended: String(r[4]) };
}

function unescapeHtml(s: string): string {
  return s
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

export async function getScanEvents(id: string): Promise<SfEvent[]> {
  // Note: SpiderFoot's own filterfp parameter returns no rows at all when set,
  // so false positives are filtered here instead (column 8).
  const rows = await sf(`/scaneventresults?id=${encodeURIComponent(id)}&eventType=ALL`, undefined, 30000);
  if (!Array.isArray(rows)) return [];
  // Row layout: [lastSeen, data, sourceData, module, confidence, visibility, risk, hash, falsePositive, ?, eventType]
  return rows
    .filter((r) => Array.isArray(r) && r[10] !== "ROOT" && Number(r[8]) !== 1)
    .map((r) => ({
      lastSeen: String(r[0]),
      data: unescapeHtml(String(r[1])),
      source: unescapeHtml(String(r[2])),
      module: String(r[3]),
      type: String(r[10]),
    }));
}

export async function stopScan(id: string): Promise<void> {
  try {
    await sf(`/stopscan?id=${encodeURIComponent(id)}`);
  } catch {
    // already finished
  }
}

export async function deleteScan(id: string): Promise<void> {
  try {
    await sf(`/scandelete?id=${encodeURIComponent(id)}`);
  } catch {
    // already gone
  }
}

/** Friendly names for the SpiderFoot event types people care about. */
export const EVENT_LABELS: Record<string, { label: string; priority: number }> = {
  EMAILADDR_COMPROMISED: { label: "Email found in a breach", priority: 1 },
  PASSWORD_COMPROMISED: { label: "Password exposed", priority: 1 },
  HASH_COMPROMISED: { label: "Password hash exposed", priority: 1 },
  PHONE_NUMBER_COMPROMISED: { label: "Phone number found in a breach", priority: 1 },
  LEAKSITE_URL: { label: "Mentioned on a leak / paste site", priority: 1 },
  LEAKSITE_CONTENT: { label: "Leak / paste site content", priority: 1 },
  PHYSICAL_ADDRESS: { label: "Physical addresses", priority: 2 },
  PHONE_NUMBER: { label: "Phone numbers", priority: 2 },
  DATE_HUMAN_DOB: { label: "Dates of birth", priority: 2 },
  EMAILADDR: { label: "Email addresses", priority: 2 },
  ACCOUNT_EXTERNAL_OWNED: { label: "Accounts on other sites", priority: 3 },
  SOCIAL_MEDIA: { label: "Social media profiles", priority: 3 },
  USERNAME: { label: "Usernames", priority: 3 },
  HUMAN_NAME: { label: "Names", priority: 3 },
  MALICIOUS_EMAILADDR: { label: "Email on spam / abuse lists", priority: 2 },
  GEOINFO: { label: "Locations", priority: 3 },
  PUBLIC_CODE_REPO: { label: "Public code repositories", priority: 4 },
  COMPANY_NAME: { label: "Companies", priority: 4 },
  SIMILAR_ACCOUNT_EXTERNAL: { label: "Possibly related accounts", priority: 4 },
  INTERNET_NAME: { label: "Related hostnames", priority: 6 },
  DOMAIN_NAME: { label: "Related domains", priority: 6 },
  EMAILADDR_DELIVERABLE: { label: "Email is deliverable", priority: 7 },
  EMAILADDR_GENERIC: { label: "Generic email addresses", priority: 7 },
  LINKED_URL_EXTERNAL: { label: "Web pages mentioning you", priority: 4 },
  RAW_RIR_DATA: { label: "Raw registry data", priority: 9 },
};
