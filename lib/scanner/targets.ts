import crypto from "crypto";
import { isIP } from "net";
import { promises as dns } from "dns";

export const VERIFY_RECORD = "_surface-scanner";
export const VERIFY_FILE = "/.well-known/surface-scanner.txt";

export interface ParsedTarget {
  kind: "url" | "host";
  value: string;
  host: string;
  isPrivate: boolean;
}

/** Accepts "https://example.com/app", "example.com", "10.0.0.5" or "192.168.1.10:8080". */
export function parseTarget(input: string): ParsedTarget | { error: string } {
  const raw = input.trim();
  if (!raw) return { error: "Enter a URL, hostname or IP address." };

  if (/^https?:\/\//i.test(raw)) {
    let u: URL;
    try {
      u = new URL(raw);
    } catch {
      return { error: "That URL isn't valid." };
    }
    if (u.username || u.password) return { error: "Don't put credentials in the URL." };
    const host = u.hostname.replace(/^\[|\]$/g, "").toLowerCase();
    const path = u.pathname.replace(/\/+$/, "");
    return {
      kind: "url",
      value: `${u.protocol}//${u.host.toLowerCase()}${path}`,
      host,
      isPrivate: isPrivateHost(host),
    };
  }

  // host[:port]
  const m = raw.match(/^([a-z0-9.\-]+|\[[0-9a-f:]+\])(?::(\d{1,5}))?$/i);
  if (!m) return { error: "Enter a URL (https://...), a hostname, or an IP address." };
  const host = m[1].replace(/^\[|\]$/g, "").toLowerCase();
  if (!isIP(host) && !/^([a-z0-9]([a-z0-9-]*[a-z0-9])?)(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*$/.test(host)) {
    return { error: "That hostname isn't valid." };
  }
  return {
    kind: "host",
    value: m[2] ? `${host}:${m[2]}` : host,
    host,
    isPrivate: isPrivateHost(host),
  };
}

/** LAN addresses, localhost and single-label / internal names can't be verified publicly. */
export function isPrivateHost(host: string): boolean {
  const v = isIP(host);
  if (v === 4) {
    const [a, b] = host.split(".").map(Number);
    return (
      a === 10 ||
      a === 127 ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 169 && b === 254) ||
      (a === 100 && b >= 64 && b <= 127) // CGNAT / Tailscale
    );
  }
  if (v === 6) {
    const h = host.toLowerCase();
    return h === "::1" || h.startsWith("fc") || h.startsWith("fd") || h.startsWith("fe80");
  }
  return (
    host === "localhost" ||
    !host.includes(".") ||
    /\.(local|lan|internal|home|home\.arpa|localdomain|test)$/.test(host) ||
    host === "host.docker.internal"
  );
}

export function newVerifyToken(): string {
  return `surface-scanner-verify=${crypto.randomBytes(16).toString("hex")}`;
}

export interface VerifyResult {
  ok: boolean;
  method?: "dns" | "http";
  detail: string;
}

/**
 * Proves control of a public host:
 *  - DNS: a TXT record on _surface-scanner.<host> (or <host>) containing the token, or
 *  - HTTP: https://<host>/.well-known/surface-scanner.txt (or http://) containing the token.
 */
export async function checkOwnership(host: string, token: string, port?: string): Promise<VerifyResult> {
  const tried: string[] = [];

  if (!isIP(host)) {
    for (const name of [`${VERIFY_RECORD}.${host}`, host]) {
      try {
        const records = await dns.resolveTxt(name);
        if (records.some((parts) => parts.join("").trim() === token)) {
          return { ok: true, method: "dns", detail: `TXT record found on ${name}` };
        }
        tried.push(`TXT ${name}: token not found`);
      } catch {
        tried.push(`TXT ${name}: no record`);
      }
    }
  }

  const hostPart = isIP(host) === 6 ? `[${host}]` : host;
  const hostWithPort = port ? `${hostPart}:${port}` : hostPart;
  for (const scheme of ["https", "http"]) {
    const url = `${scheme}://${hostWithPort}${VERIFY_FILE}`;
    try {
      const res = await fetch(url, {
        redirect: "manual", // the file must be served by the host itself
        signal: AbortSignal.timeout(8000),
        cache: "no-store",
      });
      const body = res.ok ? (await res.text()).slice(0, 4096) : "";
      if (body.includes(token)) {
        return { ok: true, method: "http", detail: `Token found at ${url}` };
      }
      tried.push(`${url}: ${res.ok ? "token not found" : `HTTP ${res.status}`}`);
    } catch {
      tried.push(`${url}: unreachable`);
    }
  }

  return { ok: false, detail: tried.join("; ") };
}

/** Port from a stored target value, if any (for the HTTP verification check). */
export function portOf(value: string, kind: string): string | undefined {
  if (kind === "url") {
    try {
      return new URL(value).port || undefined;
    } catch {
      return undefined;
    }
  }
  const m = value.match(/:(\d+)$/);
  return m && !value.includes("::") ? m[1] : undefined;
}
