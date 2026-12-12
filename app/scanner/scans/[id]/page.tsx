import { notFound } from "next/navigation";
import { CheckCircle2, ChevronDown, Download, Loader2, Square, Trash2, Wrench } from "lucide-react";
import { prisma } from "@/lib/data-broker-remover/db";
import { PROFILES, SEVERITY_ORDER } from "@/lib/scanner/profiles";
import { cancelScan, deleteScan } from "@/actions/data-broker-remover/scanner";
import { AutoRefresh } from "@/components/app/AutoRefresh";
import { ConfirmSubmit, SubmitButton } from "@/components/app/forms";
import {
  Callout,
  ErrorBanner,
  PageHeader,
  Pill,
  SEVERITY_FILL,
  SegmentedBar,
  SeverityBadge,
  StatusChip,
  formatDate,
} from "@/components/app/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Scan report" };

const ACTIVE = ["queued", "running", "cancelling"];

export default async function ScanPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const { error } = await searchParams;
  const scan = await prisma.scan.findUnique({
    where: { id: Number(id) },
    include: { target: true, findings: true },
  });
  if (!scan) notFound();

  const active = ACTIVE.includes(scan.status);
  const findings = [...scan.findings].sort(
    (a, b) =>
      SEVERITY_ORDER.indexOf(a.severity as (typeof SEVERITY_ORDER)[number]) -
        SEVERITY_ORDER.indexOf(b.severity as (typeof SEVERITY_ORDER)[number]) || a.name.localeCompare(b.name),
  );
  const counts: Record<string, number> = {};
  for (const f of findings) counts[f.severity] = (counts[f.severity] ?? 0) + 1;

  // Group identical issues (same rule) so 25 "missing header" URLs show as one item
  const groups = new Map<string, typeof findings>();
  for (const f of findings) {
    const key = `${f.engine}|${f.ruleId}`;
    groups.set(key, [...(groups.get(key) ?? []), f]);
  }

  const timeline = [
    ["Queued", scan.createdAt],
    ["Started", scan.startedAt],
    ["Finished", scan.finishedAt],
  ] as const;

  return (
    <div className="space-y-8">
      <AutoRefresh active={active} />
      <PageHeader
        back={{ href: `/scanner/targets/${scan.targetId}`, label: scan.target.label || scan.target.value }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            Scan <span className="font-mono text-slate-400">#{scan.id}</span>
            <StatusChip status={scan.status} />
          </span>
        }
        description={
          <span className="flex flex-wrap items-center gap-2">
            <Pill tone="brand">{PROFILES[scan.profile as keyof typeof PROFILES]?.name ?? scan.profile} profile</Pill>
            {scan.phase && <span className="text-slate-400">{scan.phase}</span>}
          </span>
        }
        actions={
          active ? (
            <form action={cancelScan}>
              <input type="hidden" name="id" value={scan.id} />
              <SubmitButton className="btn-danger" pendingText="Stopping" disabled={scan.status === "cancelling"}>
                <Square className="h-3.5 w-3.5" /> Stop scan
              </SubmitButton>
            </form>
          ) : (
            <>
              <a className="btn-secondary" href={`/api/scans/${scan.id}/export?format=csv`}>
                <Download className="h-4 w-4" /> CSV
              </a>
              <a className="btn-secondary" href={`/api/scans/${scan.id}/export?format=json`}>
                <Download className="h-4 w-4" /> JSON
              </a>
              <form action={deleteScan}>
                <input type="hidden" name="id" value={scan.id} />
                <ConfirmSubmit
                  title={`Delete scan #${scan.id}?`}
                  description={`This removes the scan and its ${findings.length} finding${findings.length === 1 ? "" : "s"}. Export it first if you need a copy.`}
                  confirmLabel="Delete scan"
                  pendingText="Deleting"
                >
                  <Trash2 className="h-4 w-4" /> Delete
                </ConfirmSubmit>
              </form>
            </>
          )
        }
      />

      <ErrorBanner error={error ?? (scan.status === "failed" ? scan.error ?? "Scan failed." : undefined)} />

      <section className="grid gap-4 lg:grid-cols-3">
        <div className="panel p-5 lg:col-span-2">
          <div className="flex items-baseline justify-between">
            <p className="eyebrow">Findings by severity</p>
            <p className="font-mono text-xs text-slate-500">{findings.length} total · {groups.size} unique</p>
          </div>
          <div className="mt-4 grid grid-cols-5 gap-2">
            {SEVERITY_ORDER.map((s) => (
              <div key={s} className="rounded-lg border border-line bg-canvas/40 p-3">
                <p className="flex items-center gap-1.5 text-[11px] capitalize text-slate-400">
                  <span className={`h-1.5 w-1.5 rounded-full ${SEVERITY_FILL[s]}`} />
                  {s}
                </p>
                <p className={`mt-1 text-2xl font-semibold tabular-nums ${counts[s] ? "text-white" : "text-slate-600"}`}>{counts[s] ?? 0}</p>
              </div>
            ))}
          </div>
          <div className="mt-4">
            <SegmentedBar
              label="Findings by severity"
              parts={SEVERITY_ORDER.map((s) => ({ label: s, value: counts[s] ?? 0, className: SEVERITY_FILL[s] }))}
            />
          </div>
        </div>

        <div className="panel p-5">
          <p className="eyebrow mb-4">Timeline</p>
          <ol className="relative space-y-4 border-l border-line pl-5">
            {timeline.map(([label, at]) => (
              <li key={label} className="relative">
                <span className={`absolute -left-[25px] top-1 h-2.5 w-2.5 rounded-full border-2 border-surface ${at ? "bg-brand-400" : "bg-slate-700"}`} />
                <p className="text-xs text-slate-400">{label}</p>
                <p className="font-mono text-xs text-slate-200">{formatDate(at)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {scan.status === "queued" && (
        <Callout tone="info" icon={Loader2} title="Waiting for the scanner to pick this up..." />
      )}
      {active && scan.status !== "queued" && (
        <Callout tone="info" icon={Loader2} title="Scan in progress">
          Findings appear below as they are discovered. This page refreshes automatically.
        </Callout>
      )}
      {scan.status === "done" && findings.length === 0 && <Callout tone="success" icon={CheckCircle2} title="No issues found." />}

      {groups.size > 0 && (
        <section className="space-y-2">
          <h2 className="px-1 pb-1 text-sm font-semibold text-white">Findings</h2>
          <ul className="space-y-2">
            {[...groups.values()].map((items) => {
              const f = items[0];
              return (
                <li key={`${f.engine}-${f.ruleId}`}>
                  <details className="group panel relative" open={f.severity === "critical" || f.severity === "high"}>
                    <span className={`absolute inset-y-3 left-0 w-0.5 rounded-full ${SEVERITY_FILL[f.severity] ?? SEVERITY_FILL.info}`} />
                    <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 px-5 py-4 transition-colors hover:bg-white/[0.02]">
                      <SeverityBadge severity={f.severity} />
                      <span className="font-medium text-slate-100">{f.name}</span>
                      <span className="font-mono text-xs text-slate-500">
                        {f.engine} · {f.ruleId}
                      </span>
                      <span className="ml-auto flex items-center gap-3">
                        {items.length > 1 && (
                          <span className="rounded-md border border-line bg-canvas/60 px-2 py-0.5 font-mono text-xs text-slate-400">
                            {items.length} locations
                          </span>
                        )}
                        <ChevronDown className="h-4 w-4 text-slate-500 transition-transform group-open:rotate-180" />
                      </span>
                    </summary>
                    <div className="grid gap-5 border-t border-line px-5 py-5 text-sm lg:grid-cols-2">
                      <div className="space-y-4">
                        {f.description && (
                          <div>
                            <p className="eyebrow mb-1.5">Description</p>
                            <p className="whitespace-pre-line leading-relaxed text-slate-300">{f.description}</p>
                          </div>
                        )}
                        {f.remediation && (
                          <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/[0.04] p-3.5">
                            <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                              <Wrench className="h-3.5 w-3.5" /> How to fix
                            </p>
                            <p className="whitespace-pre-line leading-relaxed text-slate-300">{f.remediation}</p>
                          </div>
                        )}
                      </div>
                      <div className="space-y-4">
                        <div>
                          <p className="eyebrow mb-1.5">Affected locations</p>
                          <ul className="max-h-72 space-y-1.5 overflow-y-auto">
                            {items.map((i) => (
                              <li key={i.id} className="code block">
                                {i.location}
                                {i.evidence && <span className="mt-1 block text-slate-500">{i.evidence}</span>}
                              </li>
                            ))}
                          </ul>
                        </div>
                        {f.references && (
                          <div>
                            <p className="eyebrow mb-1.5">References</p>
                            <ul className="space-y-1">
                              {f.references
                                .split("\n")
                                .filter(Boolean)
                                .map((r) => (
                                  <li key={r} className="break-all text-xs">
                                    {/^https?:\/\//.test(r) ? (
                                      <a href={r} target="_blank" rel="noreferrer" className="link">{r}</a>
                                    ) : (
                                      <span className="text-slate-400">{r}</span>
                                    )}
                                  </li>
                                ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </div>
                  </details>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
