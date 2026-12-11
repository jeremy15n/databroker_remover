"use client";

import { useState } from "react";
import type { Profile } from "@/lib/scanner/profiles";

export function ProfilePicker({ profiles }: { profiles: Profile[] }) {
  const [selected, setSelected] = useState(profiles[0].id);
  const current = profiles.find((p) => p.id === selected)!;

  return (
    <div className="space-y-3">
      <div className="grid gap-3 md:grid-cols-3">
        {profiles.map((p) => (
          <label
            key={p.id}
            className={`cursor-pointer rounded-md border p-3 text-sm ${
              selected === p.id ? "border-emerald-500 bg-emerald-950/30" : "border-slate-700 hover:border-slate-500"
            }`}
          >
            <input
              type="radio"
              name="profile"
              value={p.id}
              checked={selected === p.id}
              onChange={() => setSelected(p.id)}
              className="sr-only"
            />
            <span className="font-medium text-slate-100">
              {p.name}
              {p.intrusive && <span className="ml-2 text-xs text-orange-400">intrusive</span>}
            </span>
            <span className="mt-1 block text-xs text-slate-400">{p.summary}</span>
          </label>
        ))}
      </div>
      {current.intrusive && (
        <label className="flex items-start gap-2 rounded-md border border-orange-800 bg-orange-950/30 p-3 text-sm text-orange-200">
          <input type="checkbox" name="intrusive" className="mt-1" />
          I understand the active scan sends real attack payloads that can change or break data,
          and I have a backup or am scanning a test system.
        </label>
      )}
    </div>
  );
}
