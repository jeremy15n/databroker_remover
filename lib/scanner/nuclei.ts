import { spawn, ChildProcess } from "child_process";
import readline from "readline";
import fs from "fs";
import path from "path";

const NUCLEI = process.env.NUCLEI_BIN || "nuclei";

export interface NucleiFinding {
  severity: string;
  name: string;
  ruleId: string;
  location: string;
  description?: string;
  remediation?: string;
  references?: string;
  evidence?: string;
}

const TEMPLATES_DIR = path.join(process.env.HOME || "/tmp", "nuclei-templates");
const TEMPLATES_REPO = "https://github.com/projectdiscovery/nuclei-templates";

/**
 * Archive URL of the latest templates release. Uses the web redirect from
 * /releases/latest (not the rate-limited API); falls back to the main branch.
 */
async function templatesTarball(): Promise<string> {
  try {
    const res = await fetch(`${TEMPLATES_REPO}/releases/latest`, {
      redirect: "manual",
      signal: AbortSignal.timeout(15000),
    });
    const tag = res.headers.get("location")?.match(/\/tag\/([^/?#]+)/)?.[1];
    if (tag) return `${TEMPLATES_REPO}/archive/refs/tags/${tag}.tar.gz`;
  } catch {
    /* fall through */
  }
  return `${TEMPLATES_REPO}/archive/refs/heads/main.tar.gz`;
}

function run(cmd: string, args: string[]): Promise<number | null> {
  return new Promise((resolve) => {
    const p = spawn(cmd, args, { stdio: "inherit" });
    p.on("close", resolve);
    p.on("error", () => resolve(-1));
  });
}

function templateCount(): number {
  try {
    return fs.readdirSync(TEMPLATES_DIR).filter((d) => !d.startsWith(".")).length;
  } catch {
    return 0;
  }
}

/** Age of the installed templates in hours (Infinity if missing). */
function templatesAgeHours(): number {
  try {
    return (Date.now() - fs.statSync(TEMPLATES_DIR).mtimeMs) / 3600000;
  } catch {
    return Infinity;
  }
}

/**
 * Installs or updates the community templates. Nuclei's own updater uses the
 * GitHub API, which allows only 60 anonymous requests an hour per IP; when that
 * fails, fall back to the plain archive download, which isn't rate limited.
 */
export async function updateTemplates(force = false): Promise<boolean> {
  if (!force && templateCount() > 0 && templatesAgeHours() < 24) return true;

  await run(NUCLEI, ["-ut", "-duc", "-nc"]);
  if (templateCount() > 0) {
    // Mark as checked so we don't try again for a day (also covers "already up to date")
    const now = new Date();
    fs.utimesSync(TEMPLATES_DIR, now, now);
    return true;
  }

  console.log("[nuclei] updater failed, downloading the templates archive instead...");
  const tmp = `${TEMPLATES_DIR}.download`;
  const tarball = await templatesTarball();
  console.log(`[nuclei] downloading ${tarball}`);
  const code = await run("sh", [
    "-c",
    `rm -rf "${tmp}" && mkdir -p "${tmp}" && wget -qO- "${tarball}" | tar xz -C "${tmp}" --strip-components=1 ` +
      `&& rm -rf "${TEMPLATES_DIR}" && mv "${tmp}" "${TEMPLATES_DIR}"`,
  ]);
  if (code !== 0) console.error("[nuclei] archive download failed");
  return templateCount() > 0;
}

export function templatesInstalled(): boolean {
  return templateCount() > 0;
}

export interface NucleiRun {
  done: Promise<{ exitCode: number | null; stderrTail: string }>;
  kill: () => void;
}

/**
 * Runs Nuclei against exactly one target. Intrusive, DoS and fuzzing templates
 * are always excluded, and out-of-band (interactsh) callbacks are disabled so no
 * data goes to third-party servers.
 */
export function runNuclei(
  target: string,
  severities: string,
  onFinding: (f: NucleiFinding) => void,
  onProgress: (percent: number) => void,
  reachable: boolean,
): NucleiRun {
  const args = [
    "-u", target,
    "-s", severities,
    "-etags", "dos,fuzz,intrusive,bruteforce",
    "-ni",
    "-duc",
    "-jsonl",
    "-silent",
    "-nc",
    "-rl", process.env.NUCLEI_RATE_LIMIT || "50",
    "-c", "15",
    "-timeout", "10",
    "-stats", "-sj", "-si", "10",
    // By default Nuclei silently gives up on a host after 30 request errors, and
    // many templates expect errors (404s, resets), so scans of healthy sites end
    // at ~15%. Turn that off when we know the target answers; otherwise keep a
    // generous limit so an unreachable host doesn't run for hours.
    ...(reachable ? ["-nmhe"] : ["-mhe", "300"]),
  ];
  const proc: ChildProcess = spawn(NUCLEI, args, { stdio: ["ignore", "pipe", "pipe"] });
  let stderrTail = "";

  readline.createInterface({ input: proc.stdout! }).on("line", (line) => {
    if (!line.startsWith("{")) return;
    try {
      const j = JSON.parse(line);
      const info = j.info ?? {};
      const refs = Array.isArray(info.reference) ? info.reference : info.reference ? [info.reference] : [];
      const evidence = [
        ...(Array.isArray(j["extracted-results"]) ? j["extracted-results"] : []),
        j["matcher-name"] ? `matcher: ${j["matcher-name"]}` : "",
      ]
        .filter(Boolean)
        .join("\n");
      onFinding({
        severity: String(info.severity || "info").toLowerCase(),
        name: String(info.name || j["template-id"]),
        ruleId: String(j["template-id"] || "unknown"),
        location: String(j["matched-at"] || j.host || target),
        description: info.description ? String(info.description).trim() : undefined,
        remediation: info.remediation ? String(info.remediation).trim() : undefined,
        references: refs.length ? refs.join("\n") : undefined,
        evidence: evidence || undefined,
      });
    } catch {
      /* not a finding line */
    }
  });

  readline.createInterface({ input: proc.stderr! }).on("line", (line) => {
    if (line.startsWith("{") && line.includes('"percent"')) {
      try {
        onProgress(Number(JSON.parse(line).percent) || 0);
        return;
      } catch {
        /* fall through */
      }
    }
    stderrTail = (stderrTail + "\n" + line).slice(-2000);
  });

  const done = new Promise<{ exitCode: number | null; stderrTail: string }>((resolve) => {
    proc.on("close", (code) => resolve({ exitCode: code, stderrTail }));
    proc.on("error", (e) => resolve({ exitCode: -1, stderrTail: e.message }));
  });

  return { done, kill: () => proc.kill("SIGTERM") };
}
