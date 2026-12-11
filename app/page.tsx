import Link from "next/link";
import { getProfile, splitName } from "@/lib/data-broker-remover/profile";
import { buildRiskSummary, Severity } from "@/lib/data-broker-remover/risk";
import { ProfileForm } from "@/components/app/ProfileForm";
import { ErrorBanner, Notice, SeverityBadge } from "@/components/app/ui";

export const dynamic = "force-dynamic";

const LEVEL: Record<Severity | "none", { label: string; style: string; text: string }> = {
  critical: { label: "Critical", style: "border-red-700 bg-red-950/40", text: "text-red-300" },
  high: { label: "High", style: "border-orange-700 bg-orange-950/40", text: "text-orange-300" },
  medium: { label: "Medium", style: "border-yellow-700 bg-yellow-950/30", text: "text-yellow-300" },
  low: { label: "Low", style: "border-sky-800 bg-sky-950/40", text: "text-sky-300" },
  info: { label: "Low", style: "border-sky-800 bg-sky-950/40", text: "text-sky-300" },
  none: { label: "Looking good", style: "border-emerald-800 bg-emerald-950/40", text: "text-emerald-300" },
};

export default async function Overview({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; deleted?: string }>;
}) {
  const { error, deleted } = await searchParams;
  const profile = await getProfile();

  if (!profile) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        {deleted && <Notice>All your data was deleted from this app.</Notice>}
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold text-slate-100">See where your personal data is exposed</h1>
          <p className="text-slate-400">
            Check whether your email and passwords leaked in data breaches, find yourself on
            people-search sites, and send removal requests to data brokers. Start with a few
            details about yourself.
          </p>
        </div>
        <div className="card">
          <ErrorBanner error={error} />
          <div className="mt-2">
            <ProfileForm returnTo="/" submitLabel="Start my scan" />
          </div>
        </div>
      </div>
    );
  }

  const { issues, stats } = await buildRiskSummary(profile);
  const worst = issues.find((i) => i.severity !== "info")?.severity ?? "none";
  const level = LEVEL[worst];
  const { first } = splitName(profile.fullName);

  const tiles = [
    {
      label: "Breaches",
      value: stats.breaches ?? "?",
      sub: stats.breaches === null ? "couldn't check" : "containing your email",
      href: "/breaches",
    },
    {
      label: "People-search sites",
      value: stats.listed,
      sub: `listed · ${stats.unchecked} of ${stats.peopleSites} unchecked`,
      href: "/people-search",
    },
    {
      label: "Removal requests",
      value: stats.requestsSent,
      sub: stats.lastRemovalDaysAgo === null ? "not sent yet" : `last sent ${stats.lastRemovalDaysAgo} days ago`,
      href: "/removal",
    },
    {
      label: "Removed listings",
      value: stats.removed,
      sub: "confirmed on people-search sites",
      href: "/people-search",
    },
    {
      label: "Domains",
      value: stats.domainTargets,
      sub: "websites / servers you scan",
      href: "/scanner",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-100">Hi {first}, here&apos;s your exposure</h1>
          <p className="text-sm text-slate-400">
            For {profile.email} · <Link href="/settings#me" className="link">edit my info</Link>
          </p>
        </div>
      </div>

      <section className={`rounded-lg border p-5 ${level.style}`}>
        <p className="text-xs uppercase tracking-wide text-slate-400">Risk level</p>
        <p className={`text-3xl font-bold ${level.text}`}>{level.label}</p>
        <p className="mt-1 text-sm text-slate-300">
          {issues.filter((i) => i.severity !== "info").length === 0
            ? "No open issues. Re-check every few months: brokers re-add people."
            : `${issues.filter((i) => i.severity !== "info").length} things to fix, most urgent first.`}
        </p>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {tiles.map((t) => (
          <Link key={t.label} href={t.href} className="card hover:border-slate-600">
            <p className="text-xs uppercase tracking-wide text-slate-500">{t.label}</p>
            <p className="text-2xl font-semibold text-slate-100">{t.value}</p>
            <p className="text-xs text-slate-500">{t.sub}</p>
          </Link>
        ))}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-100">What to fix</h2>
        {issues.length === 0 && <p className="text-sm text-slate-500">Nothing to fix right now.</p>}
        <ul className="space-y-2">
          {issues.map((issue, i) => (
            <li key={i} className="card flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <SeverityBadge severity={issue.severity} />
                <div className="min-w-0">
                  <p className="font-medium text-slate-100">{issue.title}</p>
                  <p className="text-sm text-slate-400">{issue.detail}</p>
                </div>
              </div>
              <Link href={issue.href} className="btn-secondary shrink-0">{issue.action}</Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
