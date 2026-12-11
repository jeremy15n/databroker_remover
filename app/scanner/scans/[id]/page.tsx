import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/data-broker-remover/db";
import { PROFILES, SEVERITY_ORDER } from "@/lib/scanner/profiles";
import { cancelScan, deleteScan } from "@/actions/data-broker-remover/scanner";
import { AutoRefresh } from "@/components/app/AutoRefresh";
import { ErrorBanner, SeverityBadge, SeverityCounts, StatusChip, formatDate } from "@/components/app/ui";

export const dynamic = "force-dynamic";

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

  return (
    <div className="space-y-6">
      <AutoRefresh active={active} />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href={`/scanner/targets/${scan.targetId}`} className="text-xs text-slate-500 hover:text-slate-300">
            &larr; {scan.target.label || scan.target.value}
          </Link>
          <h1 className="text-2xl font-semibold text-slate-100">
            Scan #{scan.id} <span className="text-base font-normal text-slate-400">· {PROFILES[scan.profile as keyof typeof PROFILES]?.name}</span>
          </h1>
          <p className="mt-1 flex items-center gap-2 text-sm text-slate-400">
            <StatusChip status={scan.status} />
            {scan.phase && <span>{scan.phase}</span>}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Queued {formatDate(scan.createdAt)} · started {formatDate(scan.startedAt)} · finished {formatDate(scan.finishedAt)}
          </p>
        </div>
        <div className="flex gap-2">
          {active ? (
            <form action={cancelScan}>
              <input type="hidden" name="id" value={scan.id} />
              <button className="btn-danger" type="submit" disabled={scan.status === "cancelling"}>Stop scan</button>
            </form>
          ) : (
            <>
              <a className="btn-secondary" href={`/api/scans/${scan.id}/export?format=csv`}>CSV</a>
              <a className="btn-secondary" href={`/api/scans/${scan.id}/export?format=json`}>JSON</a>
              <form action={deleteScan}>
                <input type="hidden" name="id" value={scan.id} />
                <button className="btn-secondary" type="submit">Delete</button>
              </form>
            </>
          )}
        </div>
      </div>

      <ErrorBanner error={error ?? (scan.status === "failed" ? scan.error ?? "Scan failed." : undefined)} />

      <div className="card space-y-2">
        <SeverityCounts counts={counts} />
        {scan.status === "queued" && <p className="text-sm text-slate-400">Waiting for the scanner to pick this up...</p>}
        {active && scan.status !== "queued" && (
          <p className="text-sm text-slate-400">Findings appear below as they are discovered. This page refreshes automatically.</p>
        )}
        {scan.status === "done" && findings.length === 0 && (
          <p className="text-sm text-emerald-400">No issues found.</p>
        )}
      </div>

      <ul className="space-y-2">
        {[...groups.values()].map((items) => {
          const f = items[0];
          return (
            <li key={`${f.engine}-${f.ruleId}`}>
              <details className="card group" open={f.severity === "critical" || f.severity === "high"}>
                <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3">
                  <SeverityBadge severity={f.severity} />
                  <span className="font-medium text-slate-100">{f.name}</span>
                  <span className="text-xs text-slate-500">
                    {f.engine} · {f.ruleId}
                    {items.length > 1 && ` · ${items.length} locations`}
                  </span>
                </summary>
                <div className="mt-4 space-y-3 text-sm">
                  {f.description && <p className="whitespace-pre-line text-slate-300">{f.description}</p>}
                  {f.remediation && (
                    <div>
                      <p className="text-xs font-semibold uppercase text-slate-500">How to fix</p>
                      <p className="whitespace-pre-line text-slate-300">{f.remediation}</p>
                    </div>
                  )}
                  <div>
                    <p className="text-xs font-semibold uppercase text-slate-500">Where</p>
                    <ul className="space-y-1">
                      {items.map((i) => (
                        <li key={i.id} className="code block">
                          {i.location}
                          {i.evidence && <span className="block text-slate-400">{i.evidence}</span>}
                        </li>
                      ))}
                    </ul>
                  </div>
                  {f.references && (
                    <div>
                      <p className="text-xs font-semibold uppercase text-slate-500">References</p>
                      <ul className="space-y-1">
                        {f.references.split("\n").filter(Boolean).map((r) => (
                          <li key={r} className="break-all text-xs">
                            {/^https?:\/\//.test(r) ? (
                              <a href={r} target="_blank" rel="noreferrer" className="text-sky-400 hover:underline">{r}</a>
                            ) : (
                              <span className="text-slate-400">{r}</span>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </details>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
