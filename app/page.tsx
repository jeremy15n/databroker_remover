import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  EyeOff,
  Globe,
  KeyRound,
  Lock,
  MailX,
  Radar,
  ShieldCheck,
  UserSearch,
  UserX,
} from "lucide-react";
import { getProfile, splitName } from "@/lib/data-broker-remover/profile";
import { buildRiskSummary, Severity } from "@/lib/data-broker-remover/risk";
import { ProfileForm } from "@/components/app/ProfileForm";
import {
  ErrorBanner,
  Meter,
  Notice,
  Panel,
  PageHeader,
  Pill,
  SEVERITY_FILL,
  SEVERITY_TONE,
  SegmentedBar,
  SeverityBadge,
  StatCard,
  Tone,
} from "@/components/app/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Overview" };

/** Points deducted from 100 for each open issue. */
const WEIGHT: Record<Severity, number> = { critical: 25, high: 15, medium: 8, low: 3, info: 0 };

const LEVEL: Record<Severity | "none", { label: string; tone: Tone }> = {
  critical: { label: "Critical exposure", tone: "critical" },
  high: { label: "High exposure", tone: "serious" },
  medium: { label: "Moderate exposure", tone: "warning" },
  low: { label: "Low exposure", tone: "info" },
  info: { label: "Low exposure", tone: "info" },
  none: { label: "Well protected", tone: "good" },
};

const FEATURES = [
  { icon: KeyRound, title: "Breach monitoring", text: "See every known breach that includes your email, and check passwords without sending them." },
  { icon: UserSearch, title: "People-search sweep", text: "One-click checks and opt-outs for the sites that publish your address and relatives." },
  { icon: MailX, title: "Broker removal", text: "Send GDPR / CCPA deletion requests to dozens of data brokers from your own inbox." },
  { icon: Radar, title: "Deep OSINT search", text: "Passive SpiderFoot sweep of public sources for your email, name, phone and usernames." },
];

export default async function Overview({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; deleted?: string }>;
}) {
  const { error, deleted } = await searchParams;
  const profile = await getProfile();

  if (!profile) {
    return (
      <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:items-start">
        <div className="space-y-8 lg:sticky lg:top-24">
          {deleted && <Notice>All your data was deleted from this app.</Notice>}
          <div className="space-y-4">
            <Pill tone="brand" dot>Runs entirely on your computer</Pill>
            <h1 className="text-4xl font-semibold leading-[1.1] tracking-tight text-white sm:text-5xl">
              Find your exposed data.{" "}
              <span className="bg-gradient-to-r from-brand-300 to-sky-300 bg-clip-text text-transparent">Get it removed.</span>
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-slate-400">
              Check whether your email and passwords leaked in data breaches, find yourself on people-search sites,
              and send removal requests to data brokers. Start with a few details about yourself.
            </p>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {FEATURES.map((f) => (
              <li key={f.title} className="rounded-xl border border-line bg-surface/60 p-4">
                <f.icon className="h-4 w-4 text-brand-300" />
                <p className="mt-3 text-sm font-medium text-slate-100">{f.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">{f.text}</p>
              </li>
            ))}
          </ul>
        </div>

        <Panel title="Create your profile" description="Only name and email are required to begin." icon={Lock}>
          <div className="space-y-4">
            <ErrorBanner error={error} />
            <ProfileForm returnTo="/" submitLabel="Start my scan" />
          </div>
        </Panel>
      </div>
    );
  }

  const { issues, stats } = await buildRiskSummary(profile);
  const open = issues.filter((i) => i.severity !== "info");
  const worst = open[0]?.severity ?? "none";
  const level = LEVEL[worst];
  const score = Math.max(0, 100 - open.reduce((n, i) => n + WEIGHT[i.severity], 0));
  const { first } = splitName(profile.fullName);
  const next = open[0];

  const bySeverity = (["critical", "high", "medium", "low"] as const).map((s) => ({
    severity: s,
    count: open.filter((i) => i.severity === s).length,
  }));

  const notChecked = Math.max(0, stats.peopleSites - stats.listed - stats.pending - stats.removed - stats.notListed);
  const coverage = [
    { label: "Listed", value: stats.listed, className: "bg-orange-400", tone: "serious" as Tone },
    { label: "Opt-out sent", value: stats.pending, className: "bg-sky-400", tone: "info" as Tone },
    { label: "Removed", value: stats.removed, className: "bg-emerald-400", tone: "good" as Tone },
    { label: "Not listed", value: stats.notListed, className: "bg-emerald-700", tone: "good" as Tone },
    { label: "Not checked", value: notChecked, className: "bg-slate-600", tone: "neutral" as Tone },
  ];
  const checked = stats.peopleSites - notChecked;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Overview"
        title={`Welcome back, ${first}`}
        description={
          <>
            Exposure report for <span className="text-slate-200">{profile.email}</span> ·{" "}
            <Link href="/settings#me" className="link">Edit my info</Link>
          </>
        }
        actions={
          <>
            <Link href="/breaches" className="btn-secondary">
              <KeyRound className="h-4 w-4" /> Breaches
            </Link>
            <Link href="/removal" className="btn-primary">
              <MailX className="h-4 w-4" /> Send removals
            </Link>
          </>
        }
      />

      {/* Posture */}
      <section className="grid gap-4 lg:grid-cols-3">
        <div className="panel relative lg:col-span-2">
          <div className="bg-grid pointer-events-none absolute inset-0 opacity-40 [mask-image:linear-gradient(to_left,black,transparent_70%)]" />
          <div className="relative grid gap-6 p-6 md:grid-cols-[1.2fr_1fr]">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <p className="eyebrow">Protection score</p>
                <Pill tone={level.tone} dot>{level.label}</Pill>
              </div>
              <p className="flex items-baseline gap-2">
                <span className="text-6xl font-semibold tracking-tight text-white tabular-nums">{score}</span>
                <span className="text-lg text-slate-500">/ 100</span>
              </p>
              <Meter value={score} max={100} tone={level.tone} label="Protection score" />
              <p className="text-sm text-slate-400">
                {open.length === 0
                  ? "No open issues. Re-check every few months: brokers re-add people."
                  : `${open.length} open issue${open.length === 1 ? "" : "s"}. Fixing the most urgent first raises your score fastest.`}
              </p>
            </div>
            <div className="rounded-lg border border-line bg-canvas/40 p-4">
              <p className="eyebrow mb-3">Open issues by severity</p>
              <ul className="space-y-2.5">
                {bySeverity.map((b) => (
                  <li key={b.severity} className="flex items-center gap-3 text-sm">
                    <span className={`h-2 w-2 rounded-full ${SEVERITY_FILL[b.severity]}`} />
                    <span className="flex-1 capitalize text-slate-300">{b.severity}</span>
                    <span className={`font-mono tabular-nums ${b.count ? "text-white" : "text-slate-600"}`}>{b.count}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="panel flex flex-col">
          <div className="flex-1 space-y-3 p-6">
            <p className="eyebrow">Next best action</p>
            {next ? (
              <>
                <SeverityBadge severity={next.severity} />
                <p className="font-medium leading-snug text-white">{next.title}</p>
                <p className="text-sm leading-relaxed text-slate-400">{next.detail}</p>
              </>
            ) : (
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-400" />
                <p className="text-sm text-slate-300">You&apos;re all caught up. Nothing urgent to do.</p>
              </div>
            )}
          </div>
          {next && (
            <div className="border-t border-line p-4">
              <Link href={next.href} className="btn-primary w-full">
                {next.action} <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* KPIs */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard
          label="Breaches"
          icon={KeyRound}
          tone={stats.breaches ? "critical" : "neutral"}
          value={stats.breaches ?? "–"}
          sub={stats.breaches === null ? "Couldn't check" : "Containing your email"}
          href="/breaches"
        />
        <StatCard
          label="Listed on sites"
          icon={EyeOff}
          tone={stats.listed ? "serious" : "neutral"}
          value={stats.listed}
          sub={`${stats.unchecked} of ${stats.peopleSites} unchecked`}
          href="/people-search"
        />
        <StatCard
          label="Removal requests"
          icon={MailX}
          tone="brand"
          value={stats.requestsSent}
          sub={stats.lastRemovalDaysAgo === null ? "Not sent yet" : `Last sent ${stats.lastRemovalDaysAgo}d ago`}
          href="/removal"
        />
        <StatCard
          label="Listings removed"
          icon={UserX}
          tone={stats.removed ? "good" : "neutral"}
          value={stats.removed}
          sub="Confirmed removed"
          href="/people-search"
        />
        <StatCard
          label="Domains"
          icon={Globe}
          value={stats.domainTargets}
          sub="Sites & servers scanned"
          href="/scanner"
        />
      </section>

      {/* Queue + side */}
      <section className="grid gap-4 lg:grid-cols-3">
        <Panel
          className="lg:col-span-2"
          title="Remediation queue"
          description="Everything to fix, most urgent first."
          icon={ShieldCheck}
          bodyClassName=""
          actions={<span className="font-mono text-xs text-slate-500">{issues.length} items</span>}
        >
          {issues.length === 0 ? (
            <div className="flex items-center gap-3 p-6 text-sm text-slate-400">
              <CheckCircle2 className="h-5 w-5 text-emerald-400" /> Nothing to fix right now.
            </div>
          ) : (
            <ul className="divide-line">
              {issues.map((issue, i) => (
                <li key={i} className="group relative flex flex-wrap items-center gap-4 px-5 py-4 transition-colors hover:bg-white/[0.02]">
                  <span className={`absolute inset-y-3 left-0 w-0.5 rounded-full ${SEVERITY_FILL[issue.severity]}`} />
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <SeverityBadge severity={issue.severity} />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-100">{issue.title}</p>
                      <p className="mt-0.5 text-sm text-slate-500">{issue.detail}</p>
                    </div>
                  </div>
                  <Link
                    href={issue.href}
                    className={`${SEVERITY_TONE[issue.severity] === "critical" ? "btn-primary" : "btn-secondary"} btn-sm shrink-0`}
                  >
                    {issue.action} <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <div className="space-y-4">
          <Panel
            title="People-search coverage"
            description={`${checked} of ${stats.peopleSites} sites checked`}
            icon={UserSearch}
            actions={<Link href="/people-search" className="btn-ghost btn-sm">Open</Link>}
          >
            <div className="space-y-4">
              <SegmentedBar label="People-search sites by status" parts={coverage} />
              <ul className="space-y-2">
                {coverage.map((c) => (
                  <li key={c.label} className="flex items-center gap-3 text-sm">
                    <span className={`h-2 w-2 rounded-full ${c.className}`} />
                    <span className="flex-1 text-slate-400">{c.label}</span>
                    <span className="font-mono tabular-nums text-slate-200">{c.value}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Panel>

          <Panel title="Quick actions" bodyClassName="p-2">
            <ul>
              {[
                { href: "/breaches", icon: KeyRound, label: "Check a password" },
                { href: "/deep-search", icon: Radar, label: "Run a deep search" },
                { href: "/scanner", icon: Globe, label: "Scan a domain you own" },
              ].map((a) => (
                <li key={a.label}>
                  <Link href={a.href} className="group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-300 transition-colors hover:bg-white/[0.04] hover:text-white">
                    <a.icon className="h-4 w-4 text-slate-500 group-hover:text-brand-300" />
                    <span className="flex-1">{a.label}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-600 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-300" />
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </section>
    </div>
  );
}
