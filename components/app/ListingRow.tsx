"use client";

import { useState, useTransition } from "react";
import { setListingStatus } from "@/actions/data-broker-remover/listings";

export const LISTING_STATUSES = [
  { value: "unchecked", label: "Not checked", style: "text-slate-400 border-slate-700" },
  { value: "not-listed", label: "Not listed", style: "text-emerald-300 border-emerald-800" },
  { value: "listed", label: "Listed", style: "text-orange-300 border-orange-700" },
  { value: "opt-out-sent", label: "Opt-out sent", style: "text-sky-300 border-sky-800" },
  { value: "removed", label: "Removed", style: "text-emerald-300 border-emerald-700" },
];

export function ListingRow({
  brokerId,
  name,
  searchUrl,
  siteUrl,
  optOutUrl,
  status,
  updated,
}: {
  brokerId: number;
  name: string;
  searchUrl: string;
  siteUrl: string;
  optOutUrl: string;
  status: string;
  updated: string | null;
}) {
  const [current, setCurrent] = useState(status);
  const [pending, start] = useTransition();
  const meta = LISTING_STATUSES.find((s) => s.value === current) ?? LISTING_STATUSES[0];

  const update = (value: string) => {
    setCurrent(value);
    start(() => setListingStatus(brokerId, value));
  };

  return (
    <li className="card flex flex-wrap items-center gap-3">
      <div className="min-w-[10rem] flex-1">
        <p className="font-medium text-slate-100">{name}</p>
        <p className="text-xs text-slate-500">
          {updated ? `Updated ${updated}` : "Not checked yet"}
          {pending && " · saving..."}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <a href={searchUrl} target="_blank" rel="noreferrer" className="btn-secondary" title="Google search limited to this site, with your name filled in">
          1. Check
        </a>
        <a href={siteUrl} target="_blank" rel="noreferrer" className="btn-secondary" title="Search on the site itself">
          Site
        </a>
        <a href={optOutUrl} target="_blank" rel="noreferrer" className={current === "listed" ? "btn-primary" : "btn-secondary"}>
          2. Opt out
        </a>
        <select
          aria-label={`Status on ${name}`}
          value={current}
          onChange={(e) => update(e.target.value)}
          className={`rounded-md border bg-slate-950 px-2 py-2 text-sm ${meta.style}`}
        >
          {LISTING_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
      </div>
    </li>
  );
}
