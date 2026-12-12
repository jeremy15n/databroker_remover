"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, ExternalLink, Loader2, Radar, ServerCrash, Square, Trash2 } from "lucide-react";
import {
  DeepSearchResults,
  clearDeepSearch,
  getDeepSearchResults,
  startDeepSearch,
  stopDeepSearch,
} from "@/actions/data-broker-remover/deep-search";
import { Callout, EmptyState, Panel, Pill, Tone } from "./ui";
import { ConfirmDialog } from "./forms";

const STATUS_LABEL: Record<string, [string, Tone]> = {
  CREATED: ["starting", "neutral"],
  STARTING: ["starting", "neutral"],
  STARTED: ["running", "info"],
  RUNNING: ["running", "info"],
  FINISHED: ["finished", "good"],
  ABORTED: ["stopped", "neutral"],
  "ABORT-REQUESTED": ["stopping", "warning"],
  "ERROR-FAILED": ["failed", "critical"],
};

export function DeepSearch({
  available,
  defaults,
}: {
  available: boolean;
  defaults: { name: string; phone: string; usernames: string };
}) {
  const [name, setName] = useState(defaults.name);
  const [phone, setPhone] = useState(defaults.phone);
  const [usernames, setUsernames] = useState(defaults.usernames);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [results, setResults] = useState<DeepSearchResults | null>(null);
  const [acting, setActing] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const refresh = useCallback(async () => {
    const r = await getDeepSearchResults();
    if (r.ok) setResults(r);
    else setError(r.error);
  }, []);

  // Initial load: setState only runs after the request resolves, and not after unmount
  useEffect(() => {
    if (!available) return;
    let cancelled = false;
    getDeepSearchResults().then((r) => {
      if (cancelled) return;
      if (r.ok) setResults(r);
      else setError(r.error);
    });
    return () => {
      cancelled = true;
    };
  }, [available]);

  useEffect(() => {
    if (!results?.running) return;
    const t = setInterval(refresh, 10000);
    return () => clearInterval(t);
  }, [results?.running, refresh]);

  if (!available) {
    return (
      <EmptyState
        icon={ServerCrash}
        title="The deep search service isn't running yet"
        description={
          <>
            SpiderFoot starts with the app; the first start takes a few minutes. If this persists, run the launcher again or
            check <code className="code">docker compose logs spiderfoot</code>.
          </>
        }
      />
    );
  }

  const start = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const r = await startDeepSearch({ name, phone, usernames });
    if (!r.ok) setError(r.error);
    await refresh();
    setBusy(false);
  };

  const act = async (fn: () => Promise<unknown>) => {
    setActing(true);
    try {
      await fn();
      await refresh();
    } finally {
      setActing(false);
    }
  };

  const hasScans = (results?.scans.length ?? 0) > 0;
  const total = results?.groups.reduce((n, g) => n + g.items.length, 0) ?? 0;

  return (
    <div className="space-y-6">
      {error && <Callout tone="danger" title={error} />}

      <ConfirmDialog
        open={confirmClear}
        title="Delete deep-search results?"
        description={`This removes all ${total} findings from this app and from SpiderFoot. It can't be undone.`}
        confirmLabel="Delete results"
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => {
          setConfirmClear(false);
          act(clearDeepSearch);
        }}
      />

      {!results?.running && (
        <Panel title={hasScans ? "New search" : "Search targets"} icon={Radar} description="Your email is always searched. Add any of these to search them too.">
          <form onSubmit={start} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <label className="label" htmlFor="ds-name">Full name</label>
                <input id="ds-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Jane Doe" className="input" />
              </div>
              <div>
                <label className="label" htmlFor="ds-phone">Phone (international format)</label>
                <input id="ds-phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+15551234567" className="input font-mono" />
              </div>
              <div>
                <label className="label" htmlFor="ds-users">Usernames</label>
                <input id="ds-users" value={usernames} onChange={(e) => setUsernames(e.target.value)} placeholder="janedoe, jdoe88" className="input" />
              </div>
            </div>
            <div className="flex justify-end border-t border-line pt-4">
              <button type="submit" disabled={busy} className="btn-primary">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Radar className="h-4 w-4" />}
                {busy ? "Starting..." : hasScans ? "Start a new search" : "Start deep search"}
              </button>
            </div>
          </form>
        </Panel>
      )}

      {hasScans && results && (
        <div className="space-y-4">
          <div className="panel flex flex-wrap items-center gap-3 px-5 py-3">
            <span className="eyebrow">Scans</span>
            {results.scans.map((s, i) => {
              const [label, tone] = STATUS_LABEL[s.status] ?? [s.status.toLowerCase(), "neutral" as Tone];
              return (
                <Pill key={i} tone={tone} dot pulse={label === "running" || label === "starting"}>
                  <span className="capitalize">{s.kind}</span>: {label}
                </Pill>
              );
            })}
            <span className="ml-auto flex items-center gap-3">
              <span className="font-mono text-xs text-slate-500">{total} findings</span>
              {results.running ? (
                <button type="button" disabled={acting} onClick={() => act(stopDeepSearch)} className="btn-danger btn-sm">
                  {acting ? <Loader2 className="h-3 w-3 animate-spin" /> : <Square className="h-3 w-3" />} Stop
                </button>
              ) : (
                <button type="button" disabled={acting} onClick={() => setConfirmClear(true)} className="btn-secondary btn-sm">
                  {acting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />} Delete results
                </button>
              )}
            </span>
          </div>

          {results.running && (
            <div className="flex items-center gap-3 rounded-lg border border-sky-500/20 bg-sky-500/[0.05] px-4 py-3 text-sm text-sky-200">
              <Loader2 className="h-4 w-4 animate-spin text-sky-400" />
              Searching... {total} findings so far. Updates every 10 seconds; you can leave and come back.
            </div>
          )}

          {results.matchedBrokers.length > 0 && (
            <Callout
              tone="warning"
              title={`${results.matchedBrokers.length} data broker${results.matchedBrokers.length === 1 ? "" : "s"} found in the results`}
            >
              <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
                {results.matchedBrokers.map((b) => (
                  <li key={b.name} className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="text-slate-200">{b.name}</span>
                    {b.webFormUrl && (
                      <a className="link inline-flex items-center gap-1 text-xs" href={b.webFormUrl} target="_blank" rel="noreferrer">
                        opt-out form <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {b.hasEmail && <span className="text-xs text-slate-500">covered by removal emails</span>}
                  </li>
                ))}
              </ul>
              <Link href="/removal" className="link mt-3 inline-flex items-center gap-1 text-sm">
                Send removal requests <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Callout>
          )}

          {!results.running && total === 0 && <Callout tone="success" title="Nothing found in public sources." />}

          <div className="space-y-2">
            {results.groups.map((g) => (
              <details key={g.type} className="group panel" open={g.priority <= 1}>
                <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-3.5 transition-colors hover:bg-white/[0.02]">
                  {g.priority <= 1 && <span className="h-2 w-2 rounded-full bg-red-400" aria-hidden />}
                  <span className={`flex-1 text-sm font-medium ${g.priority <= 1 ? "text-red-300" : "text-slate-200"}`}>
                    {g.label}
                    {g.priority <= 1 && <span className="sr-only"> (sensitive)</span>}
                  </span>
                  <span className="rounded-md border border-line bg-canvas/60 px-2 py-0.5 font-mono text-xs text-slate-400">{g.items.length}</span>
                  <ChevronDown className="h-4 w-4 text-slate-500 transition-transform group-open:rotate-180" />
                </summary>
                <ul className="divide-line max-h-96 overflow-y-auto border-t border-line">
                  {g.items.slice(0, 200).map((item, i) => (
                    <li key={i} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 px-5 py-2 font-mono text-xs">
                      <span className="min-w-0 break-all text-slate-300">
                        {/^https?:\/\//.test(item.data) ? (
                          <a className="link" href={item.data} target="_blank" rel="noreferrer">{item.data}</a>
                        ) : (
                          item.data
                        )}
                      </span>
                      <span className="shrink-0 text-slate-600">{item.module.replace(/^sfp_/, "")}</span>
                    </li>
                  ))}
                  {g.items.length > 200 && <li className="px-5 py-2 text-xs text-slate-500">...and {g.items.length - 200} more</li>}
                </ul>
              </details>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
