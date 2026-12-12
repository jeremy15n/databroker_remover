import { prisma } from "./db";
import { getSmtpConfig } from "./settings";
import { hashEmail, ProfileData } from "./profile";
import { lookupBreaches } from "./breaches";
import { daysSinceUnix } from "./time";

export type Severity = "critical" | "high" | "medium" | "low" | "info";

export interface Issue {
  severity: Severity;
  title: string;
  detail: string;
  href: string;
  action: string;
}

export const SEVERITY_RANK: Record<Severity, number> = { critical: 0, high: 1, medium: 2, low: 3, info: 4 };

const REMOVAL_REFRESH_DAYS = 90;

export async function buildRiskSummary(profile: ProfileData): Promise<{
  issues: Issue[];
  stats: {
    breaches: number | null;
    breachError?: string;
    listed: number;
    unchecked: number;
    removed: number;
    pending: number;
    notListed: number;
    peopleSites: number;
    requestsSent: number;
    lastRemovalDaysAgo: number | null;
    domainTargets: number;
  };
}> {
  const issues: Issue[] = [];

  // --- Email sending ---
  const smtp = await getSmtpConfig();
  if (!smtp) {
    issues.push({
      severity: "medium",
      title: "Email sending isn't set up",
      detail: "Removal requests are sent from your own email account. Connect Gmail (or another provider) once to send them.",
      href: "/settings",
      action: "Set up email",
    });
  }

  // --- Breaches ---
  const br = await lookupBreaches(profile.email);
  let breachCount: number | null = null;
  let breachError: string | undefined;
  if (br.ok) {
    breachCount = br.breaches.length;
    const crackable = br.breaches.filter((b) => b.passwordRisk === "plaintext" || b.passwordRisk === "weak-hash");
    const otherPw = br.breaches.filter((b) => b.exposesPasswords && !crackable.includes(b));
    const rest = br.breaches.filter((b) => !b.exposesPasswords);
    if (crackable.length) {
      issues.push({
        severity: "critical",
        title: `Your password leaked in ${crackable.length} breach${crackable.length === 1 ? "" : "es"} in readable or easy-to-crack form`,
        detail: `Including ${crackable.slice(0, 3).map((b) => b.name).join(", ")}. Change those passwords and any place you reused them.`,
        href: "/breaches",
        action: "See breaches",
      });
    }
    if (otherPw.length) {
      issues.push({
        severity: "high",
        title: `Your password (hashed) was in ${otherPw.length} breach${otherPw.length === 1 ? "" : "es"}`,
        detail: "Hashed passwords can still be cracked if they were weak. Change them and turn on two-factor sign-in.",
        href: "/breaches",
        action: "See breaches",
      });
    }
    if (rest.length) {
      issues.push({
        severity: "medium",
        title: `Your email and personal details appear in ${rest.length} breach${rest.length === 1 ? "" : "es"}`,
        detail: "Expect more phishing and spam. Be wary of emails that mention these services.",
        href: "/breaches",
        action: "See breaches",
      });
    }
  } else {
    breachError = br.message;
    issues.push({ severity: "info", title: "Breach check couldn't run", detail: br.message, href: "/breaches", action: "Retry" });
  }

  // --- People-search sites ---
  const sites = await prisma.broker.findMany({
    where: { active: true, category: "people-search", webFormUrl: { not: null } },
    include: { listing: true },
  });
  const listed = sites.filter((s) => s.listing?.status === "listed");
  const pending = sites.filter((s) => s.listing?.status === "opt-out-sent");
  const removed = sites.filter((s) => s.listing?.status === "removed");
  const unchecked = sites.filter((s) => !s.listing);
  if (listed.length) {
    issues.push({
      severity: "high",
      title: `You're listed on ${listed.length} people-search site${listed.length === 1 ? "" : "s"}`,
      detail: `${listed.slice(0, 4).map((s) => s.name).join(", ")}${listed.length > 4 ? "..." : ""}. Anyone can look up your address and relatives there. Submit their opt-out forms.`,
      href: "/people-search",
      action: "Remove listings",
    });
  }
  if (pending.length) {
    issues.push({
      severity: "low",
      title: `${pending.length} opt-out request${pending.length === 1 ? "" : "s"} waiting`,
      detail: "Re-check these sites in a week or two and mark them removed.",
      href: "/people-search",
      action: "Re-check",
    });
  }
  if (unchecked.length) {
    issues.push({
      severity: listed.length ? "low" : "medium",
      title: `${unchecked.length} people-search site${unchecked.length === 1 ? "" : "s"} not checked yet`,
      detail: "Each check takes one click: we open the search with your name filled in.",
      href: "/people-search",
      action: "Check sites",
    });
  }

  // --- Removal requests ---
  const user = await prisma.user.findUnique({ where: { id: hashEmail(profile.email) } });
  const requestsSent = await prisma.removalRequest.count({ where: { userId: hashEmail(profile.email) } });
  const lastDays = user?.lastSent ? daysSinceUnix(user.lastSent) : null;
  if (lastDays === null) {
    issues.push({
      severity: "high",
      title: "Removal requests haven't been sent to data brokers",
      detail: "One click emails about 75 data brokers asking them to delete your information.",
      href: "/removal",
      action: "Send requests",
    });
  } else if (lastDays >= REMOVAL_REFRESH_DAYS) {
    issues.push({
      severity: "medium",
      title: `It's been ${lastDays} days since your last removal requests`,
      detail: "Brokers often re-add people. Send the requests again.",
      href: "/removal",
      action: "Send again",
    });
  }

  // --- Domain scans ---
  const targets = await prisma.target.findMany({
    include: { scans: { where: { status: "done" }, orderBy: { id: "desc" }, take: 1 } },
  });
  for (const t of targets) {
    const last = t.scans[0];
    if (!last) continue;
    const counts = await prisma.finding.groupBy({
      by: ["severity"],
      where: { scanId: last.id, severity: { in: ["critical", "high", "medium"] } },
      _count: true,
    });
    for (const c of counts) {
      issues.push({
        severity: c.severity as Severity,
        title: `${c._count} ${c.severity} issue${c._count === 1 ? "" : "s"} on ${t.label || t.value}`,
        detail: "Found by your latest domain scan.",
        href: `/scanner/scans/${last.id}`,
        action: "View findings",
      });
    }
  }

  issues.sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]);

  return {
    issues,
    stats: {
      breaches: breachCount,
      breachError,
      listed: listed.length,
      unchecked: unchecked.length,
      removed: removed.length,
      pending: pending.length,
      notListed: sites.filter((s) => s.listing?.status === "not-listed").length,
      peopleSites: sites.length,
      requestsSent,
      lastRemovalDaysAgo: lastDays,
      domainTargets: targets.length,
    },
  };
}
