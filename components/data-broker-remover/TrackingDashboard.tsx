"use client";

import { useState } from "react";
import { ExternalLink, Inbox, ListChecks, MousePointerClick, Search } from "lucide-react";
import { updateRequestStatus } from "@/actions/data-broker-remover/tracking";
import { TrackingEntry } from "@/lib/data-broker-remover/types";
import { EmptyState, Panel } from "@/components/app/ui";

interface TrackingDashboardProps {
  requests: TrackingEntry[];
  webFormBrokers: {
    id: number;
    name: string;
    webFormUrl: string | null;
    category: string;
  }[];
}

const STATUS: Record<string, { label: string; style: string; dot: string }> = {
  sent: { label: "Sent", style: "border-amber-500/30 bg-amber-500/10 text-amber-300", dot: "bg-amber-400" },
  acknowledged: { label: "Acknowledged", style: "border-sky-500/30 bg-sky-500/10 text-sky-300", dot: "bg-sky-400" },
  completed: { label: "Completed", style: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300", dot: "bg-emerald-400" },
  failed: { label: "Failed", style: "border-red-500/30 bg-red-500/10 text-red-300", dot: "bg-red-400" },
};

export function TrackingDashboard({ requests: initialRequests, webFormBrokers }: TrackingDashboardProps) {
  const [requests, setRequests] = useState(initialRequests);
  const [filter, setFilter] = useState<string>("all");
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const filtered = requests.filter((r) => (filter === "all" || r.status === filter) && (!q || r.brokerName.toLowerCase().includes(q)));

  const count = (s: string) => requests.filter((r) => r.status === s).length;
  const tabs = [
    { key: "all", label: "All", value: requests.length },
    ...Object.entries(STATUS).map(([key, s]) => ({ key, label: s.label, value: count(key) })),
  ];

  const handleStatusChange = async (id: number, newStatus: string) => {
    const result = await updateRequestStatus(id, newStatus);
    if (result.success) {
      setRequests((prev) =>
        prev.map((r) =>
          r.id === id ? { ...r, status: newStatus, responseDate: newStatus !== "sent" ? new Date().toISOString() : null } : r,
        ),
      );
    }
  };

  return (
    <div className="space-y-4">
      <Panel
        title="Email requests"
        icon={ListChecks}
        description="Update each broker's status as replies arrive."
        bodyClassName=""
        actions={<span className="font-mono text-xs text-slate-500">{count("completed")}/{requests.length} completed</span>}
      >
        <div className="flex flex-col gap-3 border-b border-line px-5 py-3 lg:flex-row lg:items-center lg:justify-between">
          <div role="tablist" aria-label="Filter by status" className="-mx-1 flex gap-1 overflow-x-auto px-1">
            {tabs.map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={filter === t.key}
                onClick={() => setFilter(t.key)}
                className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  filter === t.key ? "bg-white/[0.07] text-white" : "text-slate-400 hover:bg-white/[0.03] hover:text-slate-200"
                }`}
              >
                {t.key !== "all" && <span className={`h-1.5 w-1.5 rounded-full ${STATUS[t.key].dot}`} />}
                {t.label}
                <span className="font-mono tabular-nums text-slate-500">{t.value}</span>
              </button>
            ))}
          </div>
          <div className="relative lg:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter brokers..." className="input h-8 pl-8 text-xs" aria-label="Filter brokers" />
          </div>
        </div>

        {filtered.length > 0 ? (
          <>
            <div className="table-head hidden grid-cols-[minmax(0,1fr)_8rem_8rem_10rem] gap-3 border-b border-line bg-canvas/30 px-5 py-2 md:grid">
              <span>Broker</span>
              <span>Sent</span>
              <span>Response</span>
              <span>Status</span>
            </div>
            <ul className="divide-line max-h-[560px] overflow-y-auto">
              {filtered.map((r) => {
                const s = STATUS[r.status] ?? STATUS.sent;
                return (
                  <li key={r.id} className="grid items-center gap-2 px-5 py-3 transition-colors hover:bg-white/[0.02] md:grid-cols-[minmax(0,1fr)_8rem_8rem_10rem] md:gap-3">
                    <span className="flex min-w-0 items-center gap-3">
                      <span className={`h-2 w-2 shrink-0 rounded-full ${s.dot}`} />
                      <span className="truncate text-sm font-medium text-slate-100">{r.brokerName}</span>
                    </span>
                    <span className="font-mono text-xs text-slate-400">{r.sentAt.slice(0, 10)}</span>
                    <span className="font-mono text-xs text-slate-500">{r.responseDate ? r.responseDate.slice(0, 10) : "—"}</span>
                    <select
                      aria-label={`Status for ${r.brokerName}`}
                      value={r.status}
                      onChange={(e) => handleStatusChange(r.id, e.target.value)}
                      className={`h-8 w-full cursor-pointer rounded-lg border px-2 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/40 ${s.style}`}
                    >
                      {Object.entries(STATUS).map(([key, v]) => (
                        <option key={key} value={key} className="bg-surface text-slate-200">{v.label}</option>
                      ))}
                    </select>
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <div className="p-5">
            <EmptyState
              icon={Inbox}
              title={requests.length === 0 ? "No removal requests sent yet" : "No requests match"}
              description={requests.length === 0 ? "Send your first batch above. Each broker will show up here." : "Try another filter or search term."}
            />
          </div>
        )}
      </Panel>

      {webFormBrokers.length > 0 && (
        <Panel
          title="Manual opt-out required"
          icon={MousePointerClick}
          description="These brokers only accept removals through their website. Open each form and submit it."
        >
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {webFormBrokers.map((broker) => (
              <a
                key={broker.id}
                href={broker.webFormUrl!}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-between gap-3 rounded-lg border border-line bg-canvas/40 px-3 py-2.5 transition-colors hover:border-line-strong hover:bg-surface-raised"
              >
                <span className="truncate text-sm text-slate-200">{broker.name}</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-600 group-hover:text-brand-300" />
              </a>
            ))}
          </div>
        </Panel>
      )}
    </div>
  );
}
