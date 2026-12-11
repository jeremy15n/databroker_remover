import { SEVERITY_ORDER, SEVERITY_STYLE } from "@/lib/scanner/profiles";

export function ErrorBanner({ error }: { error?: string }) {
  if (!error) return null;
  return (
    <div className="rounded-md border border-red-800 bg-red-950/50 p-3 text-sm text-red-300">
      {error}
    </div>
  );
}

export function Notice({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-md border border-emerald-800 bg-emerald-950/40 p-3 text-sm text-emerald-300">
      {children}
    </div>
  );
}

export function SeverityBadge({ severity }: { severity: string }) {
  return (
    <span
      className={`inline-block rounded px-2 py-0.5 text-xs font-semibold uppercase ${SEVERITY_STYLE[severity] ?? SEVERITY_STYLE.info}`}
    >
      {severity}
    </span>
  );
}

export function SeverityCounts({ counts }: { counts: Record<string, number> }) {
  return (
    <div className="flex flex-wrap gap-1">
      {SEVERITY_ORDER.map((s) => (
        <span
          key={s}
          className={`rounded px-2 py-0.5 text-xs font-semibold ${counts[s] ? SEVERITY_STYLE[s] : "bg-slate-800 text-slate-500"}`}
          title={s}
        >
          {counts[s] ?? 0} {s}
        </span>
      ))}
    </div>
  );
}

const STATUS_STYLE: Record<string, string> = {
  queued: "text-slate-300 border-slate-600",
  running: "text-sky-300 border-sky-700",
  cancelling: "text-yellow-300 border-yellow-700",
  done: "text-emerald-300 border-emerald-700",
  failed: "text-red-300 border-red-700",
  cancelled: "text-slate-400 border-slate-700",
};

export function StatusChip({ status }: { status: string }) {
  return (
    <span className={`rounded border px-2 py-0.5 text-xs ${STATUS_STYLE[status] ?? STATUS_STYLE.queued}`}>
      {status}
    </span>
  );
}

export function formatDate(d: Date | null | undefined): string {
  if (!d) return "-";
  return d.toISOString().replace("T", " ").slice(0, 16) + " UTC";
}
