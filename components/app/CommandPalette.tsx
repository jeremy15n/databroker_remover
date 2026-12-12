"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CornerDownLeft, Search } from "lucide-react";
import { NAV_ITEMS } from "./nav";

const ACTIONS = [
  { href: "/breaches", label: "Check a password", group: "Actions", description: "k-anonymity check against known leaks" },
  { href: "/removal", label: "Send removal requests", group: "Actions", description: "Email every data broker at once" },
  { href: "/scanner", label: "Add a scan target", group: "Actions", description: "Website or server you own" },
  { href: "/settings#email", label: "Set up email sending", group: "Actions", description: "Gmail, Outlook or SMTP" },
  { href: "/settings#me", label: "Edit my info", group: "Actions", description: "Name, email, address" },
];

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useMemo(() => {
    const all = [...NAV_ITEMS.map((n) => ({ ...n, group: "Pages" })), ...ACTIONS];
    const q = query.trim().toLowerCase();
    if (!q) return all;
    return all.filter((r) => `${r.label} ${r.description}`.toLowerCase().includes(q));
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => inputRef.current?.focus(), 0);
    return () => clearTimeout(t);
  }, [open]);

  if (!open) return null;

  const go = (href: string) => {
    onClose();
    setQuery("");
    setIndex(0);
    router.push(href);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setIndex((i) => Math.min(results.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setIndex((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter" && results[index]) {
      e.preventDefault();
      go(results[index].href);
    } else if (e.key === "Escape") {
      onClose();
    }
  };

  let lastGroup = "";

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]" role="dialog" aria-modal="true" aria-label="Command palette">
      <button type="button" aria-label="Close" className="absolute inset-0 cursor-default bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-xl animate-scale-in overflow-hidden rounded-xl border border-line-strong bg-surface-raised shadow-2xl">
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search className="h-4 w-4 text-slate-500" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setIndex(0);
            }}
            onKeyDown={onKey}
            placeholder="Jump to a page or action..."
            className="h-12 flex-1 bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
            aria-activedescendant={results[index] ? `cmd-${index}` : undefined}
          />
          <span className="kbd">Esc</span>
        </div>
        <ul className="max-h-[50vh] overflow-y-auto p-2" role="listbox">
          {results.length === 0 && <li className="px-3 py-8 text-center text-sm text-slate-500">No matches</li>}
          {results.map((r, i) => {
            const header = r.group !== lastGroup ? r.group : null;
            lastGroup = r.group;
            return (
              <li key={`${r.group}-${r.label}`}>
                {header && <p className="eyebrow px-3 pb-1 pt-3 first:pt-1">{header}</p>}
                <button
                  id={`cmd-${i}`}
                  type="button"
                  role="option"
                  aria-selected={i === index}
                  onMouseEnter={() => setIndex(i)}
                  onClick={() => go(r.href)}
                  className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left ${
                    i === index ? "bg-brand-500/15 text-white" : "text-slate-300"
                  }`}
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm">{r.label}</span>
                    <span className="block truncate text-xs text-slate-500">{r.description}</span>
                  </span>
                  {i === index && <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-slate-400" />}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
