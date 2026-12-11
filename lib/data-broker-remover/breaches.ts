// Breach lookups.
//  - Free, no key: XposedOrNot (https://xposedornot.com), personal / low-volume use.
//  - Optional: Have I Been Pwned (https://haveibeenpwned.com/API/v3) with a paid key.
// Results are cached for a day because the free API is rate limited (25/hour).
// Pwned Passwords is free and k-anonymous: the browser hashes the password and
// only the first 5 hex characters of the SHA-1 hash are sent.

import { prisma } from "./db";
import { getSettings } from "./settings";

const USER_AGENT = "privacy-toolkit-selfhosted";
const CACHE_HOURS = 24;

export type PasswordRisk = "plaintext" | "weak-hash" | "strong-hash" | "none" | "unknown";

export interface Breach {
  name: string;
  domain: string;
  date: string; // year or YYYY-MM-DD
  records: number;
  dataClasses: string[];
  description: string;
  passwordRisk: PasswordRisk;
  exposesPasswords: boolean;
}

export interface BreachReport {
  ok: true;
  source: "xposedornot" | "hibp";
  breaches: Breach[];
  checkedAt: string;
}

export type BreachResult = BreachReport | { ok: false; message: string };

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

function mapXonRisk(r: string | undefined): PasswordRisk {
  switch ((r ?? "").toLowerCase()) {
    case "plaintext":
      return "plaintext";
    case "easytocrack":
      return "weak-hash";
    case "hardtocrack":
    case "stronghash":
      return "strong-hash";
    default:
      return "unknown";
  }
}

async function fromXposedOrNot(email: string): Promise<Breach[]> {
  const res = await fetch(
    `https://api.xposedornot.com/v1/breach-analytics?email=${encodeURIComponent(email)}`,
    { headers: { "user-agent": USER_AGENT }, cache: "no-store", signal: AbortSignal.timeout(20000) },
  );
  if (res.status === 429) throw new Error("The free breach service is busy (hourly limit reached). Try again in an hour.");
  if (res.status === 404) return [];
  if (!res.ok) throw new Error(`The breach service returned an error (${res.status}).`);
  const j = await res.json();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const list: any[] = j?.ExposedBreaches?.breaches_details ?? [];
  return list.map((b) => {
    const dataClasses = String(b.xposed_data ?? "").split(";").map((s: string) => s.trim()).filter(Boolean);
    const exposesPasswords = dataClasses.some((d) => /password/i.test(d));
    return {
      name: String(b.breach),
      domain: String(b.domain ?? ""),
      date: String(b.xposed_date ?? ""),
      records: Number(b.xposed_records) || 0,
      dataClasses,
      description: stripHtml(String(b.details ?? "")),
      passwordRisk: exposesPasswords ? mapXonRisk(b.password_risk) : "none",
      exposesPasswords,
    };
  });
}

async function fromHibp(email: string, key: string): Promise<Breach[]> {
  const res = await fetch(
    `https://haveibeenpwned.com/api/v3/breachedaccount/${encodeURIComponent(email)}?truncateResponse=false`,
    { headers: { "hibp-api-key": key, "user-agent": USER_AGENT }, cache: "no-store", signal: AbortSignal.timeout(20000) },
  );
  if (res.status === 404) return [];
  if (res.status === 401 || res.status === 403) throw new Error("Your Have I Been Pwned API key was rejected. Check it on the Settings page.");
  if (res.status === 429) throw new Error("Have I Been Pwned rate limit reached. Try again in a minute.");
  if (!res.ok) throw new Error(`Have I Been Pwned returned an error (${res.status}).`);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const data = (await res.json()) as any[];
  return data.map((b) => {
    const dataClasses: string[] = b.DataClasses ?? [];
    const exposesPasswords = dataClasses.some((d) => /password/i.test(d));
    return {
      name: String(b.Title ?? b.Name),
      domain: String(b.Domain ?? ""),
      date: String(b.BreachDate ?? ""),
      records: Number(b.PwnCount) || 0,
      dataClasses,
      description: stripHtml(String(b.Description ?? "")),
      passwordRisk: exposesPasswords ? "unknown" : "none",
      exposesPasswords,
    };
  });
}

/** Cached result if fresh enough, otherwise null. */
export async function cachedBreaches(email: string): Promise<BreachReport | null> {
  const row = await prisma.breachCheck.findUnique({ where: { email: email.toLowerCase() } });
  if (!row) return null;
  return {
    ok: true,
    source: row.source as BreachReport["source"],
    breaches: JSON.parse(row.data),
    checkedAt: row.checkedAt.toISOString(),
  };
}

export async function lookupBreaches(email: string, force = false): Promise<BreachResult> {
  const key = email.trim().toLowerCase();
  const cached = await cachedBreaches(key);
  if (cached && !force && Date.now() - Date.parse(cached.checkedAt) < CACHE_HOURS * 3600000) {
    return cached;
  }
  try {
    const { hibp_api_key } = await getSettings();
    const source: BreachReport["source"] = hibp_api_key ? "hibp" : "xposedornot";
    const breaches = hibp_api_key ? await fromHibp(key, hibp_api_key) : await fromXposedOrNot(key);
    breaches.sort((a, b) => b.date.localeCompare(a.date));
    const now = new Date();
    await prisma.breachCheck.upsert({
      where: { email: key },
      update: { source, data: JSON.stringify(breaches), checkedAt: now },
      create: { email: key, source, data: JSON.stringify(breaches), checkedAt: now },
    });
    return { ok: true, source, breaches, checkedAt: now.toISOString() };
  } catch (e) {
    console.error("Breach lookup failed:", e);
    if (cached) return cached; // stale data beats no data
    return { ok: false, message: e instanceof Error ? e.message : "Breach lookup failed." };
  }
}

/** Returns the raw "SUFFIX:COUNT" list for a 5-character SHA-1 prefix. */
export async function pwnedPasswordRange(prefix: string): Promise<string> {
  if (!/^[0-9A-F]{5}$/.test(prefix)) throw new Error("Invalid hash prefix");
  const res = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, {
    headers: { "user-agent": USER_AGENT, "Add-Padding": "true" },
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Pwned Passwords returned ${res.status}`);
  return res.text();
}
