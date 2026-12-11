"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Overview" },
  { href: "/breaches", label: "Breaches" },
  { href: "/people-search", label: "People search" },
  { href: "/removal", label: "Removal" },
  { href: "/deep-search", label: "Deep search" },
  { href: "/scanner", label: "Domain scan" },
  { href: "/settings", label: "Settings" },
];

export function NavBar({ needsSetup }: { needsSetup: boolean }) {
  const path = usePathname();
  return (
    <nav className="flex flex-wrap gap-1">
      {LINKS.map((l) => {
        const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
              active ? "bg-slate-800 text-white" : "text-slate-400 hover:bg-slate-900 hover:text-slate-200"
            }`}
          >
            {l.label}
            {l.href === "/settings" && needsSetup && (
              <span className="ml-1.5 inline-block h-2 w-2 rounded-full bg-amber-400" title="Setup needed" />
            )}
          </Link>
        );
      })}
    </nav>
  );
}
