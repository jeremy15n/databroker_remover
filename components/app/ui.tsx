import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { AlertTriangle, CheckCircle2, ChevronRight, Info } from "lucide-react";
import { SEVERITY_ORDER } from "@/lib/scanner/profiles";

/* ------------------------------------------------------------------ */
/* Feedback                                                            */
/* ------------------------------------------------------------------ */

export function ErrorBanner({ error }: { error?: string }) {
  if (!error) return null;
  return (
    <div role="alert" className="flex items-start gap-3 rounded-lg border border-red-500/25 bg-red-500/[0.07] px-4 py-3 text-sm text-red-200">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
      <span>{error}</span>
    </div>
  );
}

export function Notice({ children }: { children: React.ReactNode }) {
  return (
    <div role="status" className="flex items-start gap-3 rounded-lg border border-emerald-500/25 bg-emerald-500/[0.07] px-4 py-3 text-sm text-emerald-200">
      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
      <span>{children}</span>
    </div>
  );
}

export function Callout({
  tone = "info",
  title,
  children,
  icon: Icon,
}: {
  tone?: "info" | "warning" | "danger" | "success";
  title?: React.ReactNode;
  children?: React.ReactNode;
  icon?: LucideIcon;
}) {
  const styles = {
    info: ["border-brand-500/25 bg-brand-500/[0.06]", "text-brand-300", Info],
    warning: ["border-amber-500/25 bg-amber-500/[0.06]", "text-amber-300", AlertTriangle],
    danger: ["border-red-500/25 bg-red-500/[0.07]", "text-red-300", AlertTriangle],
    success: ["border-emerald-500/25 bg-emerald-500/[0.06]", "text-emerald-300", CheckCircle2],
  } as const;
  const [box, accent, DefaultIcon] = styles[tone];
  const I = Icon ?? DefaultIcon;
  return (
    <div className={`flex items-start gap-3 rounded-lg border px-4 py-3 text-sm ${box}`}>
      <I className={`mt-0.5 h-4 w-4 shrink-0 ${accent}`} />
      <div className="min-w-0 space-y-1">
        {title && <p className={`font-medium ${accent}`}>{title}</p>}
        {children && <div className="text-slate-300">{children}</div>}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Layout                                                              */
/* ------------------------------------------------------------------ */

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  back,
}: {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
      <div className="min-w-0 max-w-3xl space-y-1.5">
        {back && (
          <Link href={back.href} className="mb-1 inline-flex items-center gap-1 text-xs text-slate-500 transition-colors hover:text-slate-200">
            <ChevronRight className="h-3 w-3 rotate-180" />
            {back.label}
          </Link>
        )}
        {eyebrow && <p className="eyebrow text-brand-300/80">{eyebrow}</p>}
        <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-[28px]">{title}</h1>
        {description && <div className="text-sm leading-relaxed text-slate-400">{description}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function Panel({
  title,
  description,
  icon: Icon,
  actions,
  children,
  className = "",
  bodyClassName = "panel-body",
  id,
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  icon?: LucideIcon;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  id?: string;
}) {
  return (
    <section id={id} className={`panel scroll-mt-24 ${className}`}>
      {(title || actions) && (
        <div className="panel-header">
          <div className="flex min-w-0 items-start gap-3">
            {Icon && (
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-surface-raised text-slate-300">
                <Icon className="h-4 w-4" />
              </span>
            )}
            <div className="min-w-0">
              {title && <h2 className="panel-title">{title}</h2>}
              {description && <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{description}</p>}
            </div>
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

export function SectionHeading({ title, description, actions }: { title: string; description?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="text-base font-semibold text-white">{title}</h2>
        {description && <p className="mt-0.5 text-sm text-slate-500">{description}</p>}
      </div>
      {actions}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line-strong px-6 py-12 text-center">
      <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface-raised text-slate-400">
        <Icon className="h-5 w-5" />
      </span>
      <p className="text-sm font-medium text-slate-200">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Data display                                                        */
/* ------------------------------------------------------------------ */

export type Tone = "neutral" | "brand" | "good" | "warning" | "serious" | "critical" | "info";

export const TONE_TEXT: Record<Tone, string> = {
  neutral: "text-slate-300",
  brand: "text-brand-300",
  good: "text-emerald-300",
  warning: "text-amber-300",
  serious: "text-orange-300",
  critical: "text-red-300",
  info: "text-sky-300",
};

const TONE_PILL: Record<Tone, string> = {
  neutral: "border-slate-500/25 bg-slate-500/10 text-slate-300",
  brand: "border-brand-500/30 bg-brand-500/10 text-brand-200",
  good: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  warning: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  serious: "border-orange-500/30 bg-orange-500/10 text-orange-300",
  critical: "border-red-500/30 bg-red-500/10 text-red-300",
  info: "border-sky-500/30 bg-sky-500/10 text-sky-300",
};

const TONE_DOT: Record<Tone, string> = {
  neutral: "bg-slate-400",
  brand: "bg-brand-400",
  good: "bg-emerald-400",
  warning: "bg-amber-400",
  serious: "bg-orange-400",
  critical: "bg-red-400",
  info: "bg-sky-400",
};

export function Pill({ tone = "neutral", dot, pulse, children }: { tone?: Tone; dot?: boolean; pulse?: boolean; children: React.ReactNode }) {
  return (
    <span className={`pill ${TONE_PILL[tone]}`}>
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${TONE_DOT[tone]} ${pulse ? "animate-pulse-dot" : ""}`} />}
      {children}
    </span>
  );
}

export const SEVERITY_TONE: Record<string, Tone> = {
  critical: "critical",
  high: "serious",
  medium: "warning",
  low: "info",
  info: "neutral",
};

/** Severity fill for bars and rails. The label always travels with it. */
export const SEVERITY_FILL: Record<string, string> = {
  critical: "bg-red-500",
  high: "bg-orange-400",
  medium: "bg-amber-400",
  low: "bg-sky-400",
  info: "bg-slate-500",
};

export function SeverityBadge({ severity }: { severity: string }) {
  const tone = SEVERITY_TONE[severity] ?? "neutral";
  return (
    <span className={`pill shrink-0 uppercase tracking-wide ${TONE_PILL[tone]}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${TONE_DOT[tone]}`} />
      {severity}
    </span>
  );
}

export function SeverityCounts({ counts }: { counts: Record<string, number> }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {SEVERITY_ORDER.map((s) => {
        const n = counts[s] ?? 0;
        const tone = SEVERITY_TONE[s];
        return (
          <span
            key={s}
            className={`pill ${n ? TONE_PILL[tone] : "border-line bg-transparent text-slate-600"}`}
            title={`${n} ${s}`}
          >
            <span className="font-mono font-semibold tabular-nums">{n}</span>
            <span className="capitalize">{s}</span>
          </span>
        );
      })}
    </div>
  );
}

const STATUS_TONE: Record<string, Tone> = {
  queued: "neutral",
  running: "info",
  cancelling: "warning",
  done: "good",
  failed: "critical",
  cancelled: "neutral",
};

export function StatusChip({ status }: { status: string }) {
  const tone = STATUS_TONE[status] ?? "neutral";
  return (
    <Pill tone={tone} dot pulse={status === "running" || status === "queued"}>
      <span className="capitalize">{status}</span>
    </Pill>
  );
}

/** KPI tile: label, value, supporting line. Links through when href is given. */
export function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  tone = "neutral",
  href,
}: {
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  icon?: LucideIcon;
  tone?: Tone;
  href?: string;
}) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-slate-400">{label}</p>
        {Icon && <Icon className={`h-4 w-4 ${tone === "neutral" ? "text-slate-500" : TONE_TEXT[tone]}`} />}
      </div>
      <p className="mt-3 text-[28px] font-semibold leading-none tracking-tight text-white tabular-nums">{value}</p>
      {sub && <p className={`mt-2 text-xs text-slate-500 ${href ? "pr-5" : ""}`}>{sub}</p>}
      {href && (
        <ChevronRight className="absolute bottom-4 right-4 h-4 w-4 text-slate-600 transition-all group-hover:translate-x-0.5 group-hover:text-slate-300" />
      )}
    </>
  );
  const cls = "group relative block rounded-xl border border-line bg-surface p-4 shadow-panel";
  return href ? (
    <Link href={href} className={`${cls} transition-colors hover:border-line-strong hover:bg-surface-raised`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/** Ratio against a whole. Track is a dim step of the fill's own hue. */
export function Meter({ value, max, tone = "brand", label }: { value: number; max: number; tone?: Tone; label: string }) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  const fill: Record<Tone, [string, string]> = {
    neutral: ["bg-slate-400", "bg-slate-400/15"],
    brand: ["bg-brand-400", "bg-brand-400/15"],
    good: ["bg-emerald-400", "bg-emerald-400/15"],
    warning: ["bg-amber-400", "bg-amber-400/15"],
    serious: ["bg-orange-400", "bg-orange-400/15"],
    critical: ["bg-red-500", "bg-red-500/15"],
    info: ["bg-sky-400", "bg-sky-400/15"],
  };
  const [bar, track] = fill[tone];
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      className={`h-2 w-full overflow-hidden rounded-full ${track}`}
    >
      <div className={`h-full rounded-full ${bar} transition-[width] duration-700`} style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Thin segmented bar: one whole split into parts. The list beside it carries the figures. */
export function SegmentedBar({ parts, label }: { parts: { label: string; value: number; className: string }[]; label: string }) {
  const total = parts.reduce((n, p) => n + p.value, 0);
  const visible = parts.filter((p) => p.value > 0);
  return (
    <div
      role="img"
      aria-label={`${label}: ${parts.map((p) => `${p.label} ${p.value}`).join(", ")}`}
      className="flex h-2 w-full gap-[2px] overflow-hidden rounded-full bg-slate-500/10"
    >
      {total > 0 &&
        visible.map((p) => (
          <div
            key={p.label}
            title={`${p.label}: ${p.value} (${Math.round((p.value / total) * 100)}%)`}
            className={`h-full first:rounded-l-full last:rounded-r-full ${p.className}`}
            style={{ width: `${(p.value / total) * 100}%` }}
          />
        ))}
    </div>
  );
}

export function KeyValue({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2 text-sm">
      <dt className="shrink-0 text-slate-500">{label}</dt>
      <dd className="min-w-0 truncate text-right text-slate-200">{children}</dd>
    </div>
  );
}

export function formatDate(d: Date | null | undefined): string {
  if (!d) return "-";
  return d.toISOString().replace("T", " ").slice(0, 16) + " UTC";
}
