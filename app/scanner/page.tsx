import Link from "next/link";
import { AlertTriangle, BadgeCheck, ChevronRight, Globe, Plus, Server, ShieldAlert, Target as TargetIcon } from "lucide-react";
import { prisma } from "@/lib/data-broker-remover/db";
import { addTarget } from "@/actions/data-broker-remover/scanner";
import { SubmitButton } from "@/components/app/forms";
import { Callout, EmptyState, ErrorBanner, PageHeader, Panel, Pill, SeverityCounts, StatCard, StatusChip, formatDate } from "@/components/app/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Domain scan" };

export default async function ScannerHome({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const targets = await prisma.target.findMany({
    orderBy: { createdAt: "desc" },
    include: { scans: { orderBy: { id: "desc" }, take: 1 } },
  });
  const lastScanIds = targets.flatMap((t) => t.scans.map((s) => s.id));
  const counts = await prisma.finding.groupBy({
    by: ["scanId", "severity"],
    where: { scanId: { in: lastScanIds } },
    _count: true,
  });
  const countsFor = (scanId: number) =>
    Object.fromEntries(counts.filter((c) => c.scanId === scanId).map((c) => [c.severity, c._count]));

  const verified = targets.filter((t) => t.verifiedAt).length;
  const sum = (sev: string) => counts.filter((c) => c.severity === sev).reduce((n, c) => n + c._count, 0);
  const critHigh = sum("critical") + sum("high");

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Attack surface"
        title="Domain scan"
        description={
          <>
            Check websites and servers you own for known vulnerabilities and misconfigurations, using{" "}
            <a className="link" href="https://github.com/projectdiscovery/nuclei" target="_blank" rel="noreferrer">Nuclei</a> and{" "}
            <a className="link" href="https://www.zaproxy.org/" target="_blank" rel="noreferrer">OWASP ZAP</a>.
          </>
        }
      />

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Targets" icon={TargetIcon} value={targets.length} sub="Sites & servers" />
        <StatCard label="Verified" icon={BadgeCheck} tone={verified ? "good" : "neutral"} value={verified} sub={`${targets.length - verified} awaiting ownership check`} />
        <StatCard label="Critical & high" icon={ShieldAlert} tone={critHigh ? "critical" : "neutral"} value={critHigh} sub="In latest scans" />
        <StatCard label="Medium" icon={AlertTriangle} tone={sum("medium") ? "warning" : "neutral"} value={sum("medium")} sub="In latest scans" />
      </section>

      <Panel title="Add a target" icon={Plus} description="Public targets need a quick ownership check (DNS record or file). Machines on your own network only need you to confirm you're allowed to scan them.">
        <form action={addTarget} className="space-y-4">
          <ErrorBanner error={error} />
          <div className="grid gap-3 md:grid-cols-[2fr_1fr_auto]">
            <input name="target" required className="input font-mono" placeholder="https://example.com, example.com or 192.168.1.10" aria-label="Target" />
            <input name="label" className="input" placeholder="Label (optional)" aria-label="Label" />
            <SubmitButton className="btn-primary h-10" pendingText="Adding">
              <Plus className="h-4 w-4" /> Add target
            </SubmitButton>
          </div>
          <Callout tone="warning" title="Only scan systems you own or have written permission to test.">
            Unauthorized scanning is illegal in most countries.
          </Callout>
        </form>
      </Panel>

      <Panel title="Targets" icon={Globe} bodyClassName="" actions={<span className="font-mono text-xs text-slate-500">{targets.length} total</span>}>
        {targets.length === 0 ? (
          <div className="p-5">
            <EmptyState icon={Globe} title="No targets yet" description="Add a website or server you own above to run your first scan." />
          </div>
        ) : (
          <>
            <div className="table-head hidden grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto] gap-4 border-b border-line bg-canvas/30 px-5 py-2 md:grid">
              <span>Target</span>
              <span>Last scan</span>
              <span className="pr-6">Findings</span>
            </div>
            <ul className="divide-line">
              {targets.map((t) => {
                const last = t.scans[0];
                const Icon = t.kind === "url" ? Globe : Server;
                return (
                  <li key={t.id}>
                    <Link
                      href={`/scanner/targets/${t.id}`}
                      className="group grid items-center gap-3 px-5 py-4 transition-colors hover:bg-white/[0.02] md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto] md:gap-4"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-surface-raised text-slate-400">
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-100">{t.label || t.value}</p>
                          <p className="mt-0.5 flex flex-wrap items-center gap-2">
                            {t.label && <span className="truncate font-mono text-[11px] text-slate-500">{t.value}</span>}
                            {t.verifiedAt ? <Pill tone="good" dot>Verified</Pill> : <Pill tone="warning" dot>Unverified</Pill>}
                            {t.isPrivate && <Pill>Private network</Pill>}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        {last ? (
                          <>
                            <StatusChip status={last.status} />
                            <span className="font-mono">{formatDate(last.createdAt)}</span>
                          </>
                        ) : (
                          "Never scanned"
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        {last && <SeverityCounts counts={countsFor(last.id)} />}
                        <ChevronRight className="hidden h-4 w-4 text-slate-600 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-300 md:block" />
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </Panel>
    </div>
  );
}
