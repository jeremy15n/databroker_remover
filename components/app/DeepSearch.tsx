"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  DeepSearchResults,
  clearDeepSearch,
  getDeepSearchResults,
  startDeepSearch,
  stopDeepSearch,
} from "@/actions/data-broker-remover/deep-search";

const STATUS_LABEL: Record<string, string> = {
  CREATED: "starting",
  STARTING: "starting",
  STARTED: "running",
  RUNNING: "running",
  FINISHED: "finished",
  ABORTED: "stopped",
  "ABORT-REQUESTED": "stopping",
  "ERROR-FAILED": "failed",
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
      <div className="card text-sm text-slate-400">
        The deep search service (SpiderFoot) isn&apos;t running yet. It starts with the app; the first
        start takes a few minutes. If this persists, run the launcher again or check{" "}
        <code className="code">docker compose logs spiderfoot</code>.
      </div>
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

  const hasScans = (results?.scans.length ?? 0) > 0;
  const total = results?.groups.reduce((n, g) => n + g.items.length, 0) ?? 0;

  return (
    <div className="space-y-4">
      {error && <p className="text-sm text-red-400">{error}</p>}

      {!results?.running && (
        <form onSubmit={start} className="card space-y-3">
          <p className="text-sm text-slate-400">Your email is always searched. Add any of these to search them too:</p>
          <div className="grid gap-3 md:grid-cols-3">
            <div>
              <label className="label">Full name</label>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Jane Doe" className="input" />
            </div>
            <div>
              <label className="label">Phone (international format)</label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+15551234567" className="input" />
            </div>
            <div>
              <label className="label">Usernames</label>
              <input value={usernames} onChange={(e) => setUsernames(e.target.value)} placeholder="janedoe, jdoe88" className="input" />
            </div>
          </div>
          <button type="submit" disabled={busy} className="btn-primary w-full">
            {busy ? "Starting..." : hasScans ? "Start a new search" : "Start deep search"}
          </button>
        </form>
      )}

      {hasScans && results && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {results.scans.map((s, i) => (
              <span key={i} className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-slate-300">
                {s.kind}: {STATUS_LABEL[s.status] ?? s.status.toLowerCase()}
              </span>
            ))}
            {results.running ? (
              <button type="button" onClick={() => stopDeepSearch().then(refresh)} className="btn-danger ml-auto">
                Stop
              </button>
            ) : (
              <button type="button" onClick={() => clearDeepSearch().then(refresh)} className="btn-secondary ml-auto">
                Delete results
              </button>
            )}
          </div>

          {results.running && (
            <p className="text-sm text-slate-400">Searching... {total} findings so far. Updates every 10 seconds; you can leave and come back.</p>
          )}

          {results.matchedBrokers.length > 0 && (
            <div className="space-y-2 rounded-md border border-amber-700 bg-amber-950/30 p-4">
              <p className="font-medium text-amber-300">
                {results.matchedBrokers.length} data broker{results.matchedBrokers.length === 1 ? "" : "s"} found in the results
              </p>
              <ul className="list-disc pl-5 text-sm text-slate-300">
                {results.matchedBrokers.map((b) => (
                  <li key={b.name}>
                    {b.name}
                    {b.webFormUrl && (
                      <>
                        {" "}- <a className="link" href={b.webFormUrl} target="_blank" rel="noreferrer">opt-out form</a>
                      </>
                    )}
                    {b.hasEmail && <span className="text-slate-500"> (covered by the removal emails)</span>}
                  </li>
                ))}
              </ul>
              <Link href="/removal" className="link text-sm">Send removal requests &rarr;</Link>
            </div>
          )}

          {!results.running && total === 0 && <p className="text-emerald-400">Nothing found in public sources.</p>}

          {results.groups.map((g) => (
            <details key={g.type} className="card" open={g.priority <= 1}>
              <summary className="flex cursor-pointer justify-between text-slate-200">
                <span className={g.priority <= 1 ? "font-medium text-red-400" : ""}>{g.label}</span>
                <span className="text-sm text-slate-500">{g.items.length}</span>
              </summary>
              <ul className="mt-3 space-y-1">
                {g.items.slice(0, 200).map((item, i) => (
                  <li key={i} className="break-all text-xs text-slate-300">
                    {/^https?:\/\//.test(item.data) ? (
                      <a className="link" href={item.data} target="_blank" rel="noreferrer">{item.data}</a>
                    ) : (
                      item.data
                    )}
                    <span className="text-slate-600"> - via {item.module.replace(/^sfp_/, "")}</span>
                  </li>
                ))}
                {g.items.length > 200 && <li className="text-xs text-slate-500">...and {g.items.length - 200} more</li>}
              </ul>
            </details>
          ))}
        </div>
      )}
    </div>
  );
}
