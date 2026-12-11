// Small client for the OWASP ZAP API (https://www.zaproxy.org/docs/api/).

const BASE = (process.env.ZAP_URL || "http://zap:8080").replace(/\/$/, "");
const KEY = process.env.ZAP_API_KEY || "";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function zap(path: string, params: Record<string, string | number | boolean> = {}): Promise<any> {
  const qs = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]));
  const res = await fetch(`${BASE}${path}?${qs}`, {
    headers: { "X-ZAP-API-Key": KEY },
    cache: "no-store",
    signal: AbortSignal.timeout(60000),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`ZAP ${path} failed: ${body.message || res.status}`);
  return body;
}

export async function zapAvailable(): Promise<boolean> {
  try {
    await zap("/JSON/core/view/version/");
    return true;
  } catch {
    return false;
  }
}

export async function waitForZap(timeoutMs = 120000): Promise<boolean> {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    if (await zapAvailable()) return true;
    await new Promise((r) => setTimeout(r, 3000));
  }
  return false;
}

/** Fresh session so findings from a previous scan don't leak into this one. */
export async function newSession(): Promise<void> {
  await zap("/JSON/core/action/newSession/", { overwrite: true });
}

export async function accessUrl(url: string): Promise<void> {
  await zap("/JSON/core/action/accessUrl/", { url, followRedirects: true });
}

export async function startSpider(url: string, maxMinutes: number): Promise<string> {
  await zap("/JSON/spider/action/setOptionMaxDuration/", { Integer: maxMinutes });
  const r = await zap("/JSON/spider/action/scan/", { url, recurse: true, subtreeOnly: true, maxChildren: 0 });
  return String(r.scan);
}

export async function spiderStatus(id: string): Promise<number> {
  return Number((await zap("/JSON/spider/view/status/", { scanId: id })).status);
}

export async function passiveRecordsLeft(): Promise<number> {
  return Number((await zap("/JSON/pscan/view/recordsToScan/")).recordsToScan);
}

export async function startActiveScan(url: string, maxMinutes: number): Promise<string> {
  await zap("/JSON/ascan/action/setOptionMaxScanDurationInMins/", { Integer: maxMinutes });
  const r = await zap("/JSON/ascan/action/scan/", { url, recurse: true, inScopeOnly: false });
  return String(r.scan);
}

export async function activeScanStatus(id: string): Promise<number> {
  return Number((await zap("/JSON/ascan/view/status/", { scanId: id })).status);
}

export async function stopAll(): Promise<void> {
  await Promise.allSettled([
    zap("/JSON/spider/action/stopAllScans/"),
    zap("/JSON/ascan/action/stopAllScans/"),
  ]);
}

export interface ZapAlert {
  name: string;
  risk: string;
  pluginId: string;
  url: string;
  param: string;
  description: string;
  solution: string;
  reference: string;
  evidence: string;
  other: string;
  cweid: string;
}

/** All alerts whose URL starts with baseUrl (keeps results scoped to the target). */
export async function getAlerts(baseUrl: string): Promise<ZapAlert[]> {
  const out: ZapAlert[] = [];
  for (let start = 0; ; start += 500) {
    const r = await zap("/JSON/core/view/alerts/", { baseurl: baseUrl, start, count: 500 });
    const page = (r.alerts ?? []) as ZapAlert[];
    out.push(...page);
    if (page.length < 500) break;
  }
  return out;
}

export function zapRiskToSeverity(risk: string): string {
  switch (risk.toLowerCase()) {
    case "high":
      return "high";
    case "medium":
      return "medium";
    case "low":
      return "low";
    default:
      return "info";
  }
}
