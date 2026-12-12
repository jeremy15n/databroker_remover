"use client";

import { useMemo, useState, useTransition } from "react";
import { ExternalLink, Search, SearchCheck, UserX } from "lucide-react";
import { setListingStatus } from "@/actions/data-broker-remover/listings";
import { EmptyState } from "./ui";

export const LISTING_STATUSES = [
  { value: "listed", label: "Listed", style: "text-orange-300 border-orange-500/30 bg-orange-500/10", dot: "bg-orange-400" },
  { value: "unchecked", label: "Not checked", style: "text-slate-300 border-slate-500/25 bg-slate-500/10", dot: "bg-slate-500" },
  { value: "opt-out-sent", label: "Opt-out sent", style: "text-sky-300 border-sky-500/30 bg-sky-500/10", dot: "bg-sky-400" },
  { value: "not-listed", label: "Not listed", style: "text-emerald-300 border-emerald-500/25 bg-emerald-500/10", dot: "bg-emerald-700" },
  { value: "removed", label: "Removed", style: "text-emerald-300 border-emerald-500/30 bg-emerald-500/10", dot: "bg-emerald-400" },
];

export interface ListingData {
  id: number;
  name: string;
  searchUrl: string;
  siteUrl: string;
  optOutUrl: string;
  status: string;
  updated: string | null;
}

function ListingRow({ row, status, onChange }: { row: ListingData; status: string; onChange: (value: string) => void }) {
  const [pending, start] = useTransition();
  const meta = LISTING_STATUSES.find((s) => s.value === status) ?? LISTING_STATUSES[1];

  const update = (value: string) => {
    onChange(value);
    start(() => setListingStatus(row.id, value));
  };

  return (
    <li className="grid items-center gap-3 px-5 py-3.5 transition-colors hover:bg-white/[0.02] md:grid-cols-[minmax(0,1fr)_auto_10rem]">
      <div className="flex min-w-0 items-center gap-3">
        <span className={`h-2 w-2 shrink-0 rounded-full ${meta.dot}`} />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-slate-100">{row.name}</p>
          <p className="font-mono text-[11px] text-slate-500">
            {row.updated ? `Updated ${row.updated}` : "Never checked"}
            {pending && " · saving..."}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <a href={row.searchUrl} target="_blank" rel="noreferrer" className="btn-secondary btn-sm" title="Google search limited to this site, with your name filled in">
          <SearchCheck className="h-3.5 w-3.5" /> Check
        </a>
        <a href={row.siteUrl} target="_blank" rel="noreferrer" className="btn-ghost btn-sm" title="Search on the site itself">
          Site <ExternalLink className="h-3 w-3" />
        </a>
        <a href={row.optOutUrl} target="_blank" rel="noreferrer" className={`${status === "listed" ? "btn-primary" : "btn-secondary"} btn-sm`}>
          <UserX className="h-3.5 w-3.5" /> Opt out
        </a>
      </div>
      <select
        aria-label={`Status on ${row.name}`}
        value={status}
        onChange={(e) => update(e.target.value)}
        className={`h-8 w-full cursor-pointer rounded-lg border px-2 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/40 ${meta.style}`}
      >
        {LISTING_STATUSES.map((s) => (
          <option key={s.value} value={s.value} className="bg-surface text-slate-200">{s.label}</option>
        ))}
      </select>
    </li>
  );
}

export function ListingTable({ rows }: { rows: ListingData[] }) {
  const [statuses, setStatuses] = useState<Record<number, string>>(() => Object.fromEntries(rows.map((r) => [r.id, r.status])));
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: rows.length };
    for (const s of Object.values(statuses)) c[s] = (c[s] ?? 0) + 1;
    return c;
  }, [rows.length, statuses]);

  const q = query.trim().toLowerCase();
  const visible = rows.filter((r) => (filter === "all" || statuses[r.id] === filter) && (!q || r.name.toLowerCase().includes(q)));
  const tabs = [{ value: "all", label: "All" }, ...LISTING_STATUSES];

  return (
    <div className="panel">
      <div className="flex flex-col gap-3 border-b border-line px-5 py-3 lg:flex-row lg:items-center lg:justify-between">
        <div role="tablist" aria-label="Filter by status" className="-mx-1 flex gap-1 overflow-x-auto px-1">
          {tabs.map((t) => (
            <button
              key={t.value}
              role="tab"
              aria-selected={filter === t.value}
              type="button"
              onClick={() => setFilter(t.value)}
              className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                filter === t.value ? "bg-white/[0.07] text-white" : "text-slate-400 hover:bg-white/[0.03] hover:text-slate-200"
              }`}
            >
              {t.label}
              <span className="font-mono tabular-nums text-slate-500">{counts[t.value] ?? 0}</span>
            </button>
          ))}
        </div>
        <div className="relative lg:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter sites..." className="input h-8 pl-8 text-xs" aria-label="Filter sites" />
        </div>
      </div>

      <div className="table-head hidden grid-cols-[minmax(0,1fr)_auto_10rem] gap-3 border-b border-line bg-canvas/30 px-5 py-2 md:grid">
        <span>Site</span>
        <span>Actions</span>
        <span>Status</span>
      </div>

      {visible.length === 0 ? (
        <div className="p-5">
          <EmptyState icon={Search} title="No sites match" description="Try another filter or search term." />
        </div>
      ) : (
        <ul className="divide-line">
          {visible.map((r) => (
            <ListingRow key={r.id} row={r} status={statuses[r.id]} onChange={(v) => setStatuses((s) => ({ ...s, [r.id]: v }))} />
          ))}
        </ul>
      )}
    </div>
  );
}
