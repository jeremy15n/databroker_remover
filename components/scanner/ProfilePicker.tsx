"use client";

import { useState } from "react";
import { Check, Gauge, Rocket, Zap } from "lucide-react";
import type { Profile } from "@/lib/scanner/profiles";

const ICONS = { quick: Zap, standard: Gauge, full: Rocket } as const;

export function ProfilePicker({ profiles }: { profiles: Profile[] }) {
  const [selected, setSelected] = useState(profiles[0].id);
  const current = profiles.find((p) => p.id === selected)!;

  return (
    <div className="space-y-3">
      <p className="label">Scan profile</p>
      <div className="grid gap-3 md:grid-cols-3">
        {profiles.map((p) => {
          const active = selected === p.id;
          const Icon = ICONS[p.id] ?? Gauge;
          return (
            <label key={p.id} className={`choice ${active ? "choice-active" : ""}`}>
              <input type="radio" name="profile" value={p.id} checked={active} onChange={() => setSelected(p.id)} className="sr-only" />
              <span className="flex items-center gap-2">
                <Icon className={`h-4 w-4 ${active ? "text-brand-300" : "text-slate-500"}`} />
                <span className="font-medium text-slate-100">{p.name}</span>
                {p.intrusive && <span className="pill border-orange-500/30 bg-orange-500/10 text-orange-300">Intrusive</span>}
                {active && <Check className="ml-auto h-4 w-4 text-brand-300" />}
              </span>
              <span className="mt-1.5 block text-xs leading-relaxed text-slate-400">{p.summary}</span>
            </label>
          );
        })}
      </div>
      {current.intrusive && (
        <label className="flex items-start gap-3 rounded-lg border border-orange-500/30 bg-orange-500/[0.07] p-3.5 text-sm text-orange-200">
          <input type="checkbox" name="intrusive" className="checkbox" />
          I understand the active scan sends real attack payloads that can change or break data, and I have a backup or am
          scanning a test system.
        </label>
      )}
    </div>
  );
}
