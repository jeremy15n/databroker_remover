"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, HardDrive, Menu, Search, ShieldCheck, X } from "lucide-react";
import { CommandPalette } from "./CommandPalette";
import { NAV, currentNav, isActive } from "./nav";

interface ShellProps {
  children: React.ReactNode;
  needsSetup: boolean;
  user: { name: string; email: string } | null;
}

function Brand() {
  return (
    <Link href="/" className="flex items-center gap-2.5">
      <span className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand-400 to-brand-700 shadow-glow">
        <ShieldCheck className="h-[18px] w-[18px] text-white" strokeWidth={2.25} />
      </span>
      <span className="leading-tight">
        <span className="block text-sm font-semibold tracking-tight text-white">Privacy Toolkit</span>
        <span className="block text-[11px] text-slate-500">Exposure management</span>
      </span>
    </Link>
  );
}

function SidebarContent({ path, needsSetup, user, onNavigate }: { path: string; needsSetup: boolean; user: ShellProps["user"]; onNavigate?: () => void }) {
  const initials = user?.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center px-5">
        <Brand />
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4" aria-label="Main">
        {NAV.map((group) => (
          <div key={group.label}>
            <p className="eyebrow mb-2 px-3">{group.label}</p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = isActive(item.href, path);
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={`group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                        active ? "bg-white/[0.06] text-white" : "text-slate-400 hover:bg-white/[0.03] hover:text-slate-100"
                      }`}
                    >
                      {active && <span className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-brand-400" />}
                      <Icon className={`h-4 w-4 shrink-0 ${active ? "text-brand-300" : "text-slate-500 group-hover:text-slate-300"}`} />
                      <span className="flex-1 truncate">{item.label}</span>
                      {item.href === "/settings" && needsSetup && (
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-400" title="Setup needed" aria-label="Setup needed" />
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="space-y-3 border-t border-line p-3">
        <div className="flex items-start gap-2.5 rounded-lg border border-line bg-canvas/50 p-3">
          <HardDrive className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
          <p className="text-[11px] leading-relaxed text-slate-500">
            <span className="font-medium text-slate-300">Local only.</span> Data stays in this app&apos;s database and goes only to the services each check names.
          </p>
        </div>
        {user ? (
          <Link href="/settings#me" onClick={onNavigate} className="flex items-center gap-3 rounded-lg px-2 py-1.5 transition-colors hover:bg-white/[0.04]">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line-strong bg-surface-raised text-xs font-semibold text-slate-200">
              {initials || "?"}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm text-slate-200">{user.name}</span>
              <span className="block truncate text-[11px] text-slate-500">{user.email}</span>
            </span>
          </Link>
        ) : (
          <p className="px-2 text-xs text-slate-500">No profile yet</p>
        )}
      </div>
    </div>
  );
}

export function AppShell({ children, needsSetup, user }: ShellProps) {
  const path = usePathname();
  const [drawer, setDrawer] = useState(false);
  const [palette, setPalette] = useState(false);
  const current = currentNav(path);
  const isDetail = current && path !== current.href;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="min-h-screen">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-brand-500 focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Skip to content
      </a>
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-line bg-surface/80 backdrop-blur-xl lg:block">
        <SidebarContent path={path} needsSetup={needsSetup} user={user} />
      </aside>

      {/* Mobile drawer */}
      {drawer && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setDrawer(false)} />
          <aside className="relative h-full w-72 animate-fade-in border-r border-line bg-surface">
            <button type="button" onClick={() => setDrawer(false)} className="btn-ghost absolute right-2 top-3 h-9 w-9 px-0" aria-label="Close menu">
              <X className="h-4 w-4" />
            </button>
            <SidebarContent path={path} needsSetup={needsSetup} user={user} onNavigate={() => setDrawer(false)} />
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-canvas/75 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <button type="button" onClick={() => setDrawer(true)} className="btn-ghost h-9 w-9 px-0 lg:hidden" aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>

          <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm">
            <span className="hidden text-slate-500 sm:inline">{current?.group ?? "Monitor"}</span>
            <ChevronRight className="hidden h-3.5 w-3.5 text-slate-600 sm:inline" />
            {isDetail ? (
              <>
                <Link href={current.href} className="truncate text-slate-400 hover:text-slate-200">{current.label}</Link>
                <ChevronRight className="h-3.5 w-3.5 text-slate-600" />
                <span className="truncate text-slate-200">Details</span>
              </>
            ) : (
              <span className="truncate font-medium text-slate-200">{current?.label ?? "Overview"}</span>
            )}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPalette(true)}
              className="flex h-9 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-sm text-slate-500 transition-colors hover:border-line-strong hover:text-slate-300 sm:w-64"
            >
              <Search className="h-4 w-4" />
              <span className="hidden flex-1 text-left sm:inline">Search...</span>
              <span className="hidden items-center gap-0.5 sm:flex">
                <span className="kbd">Ctrl</span>
                <span className="kbd">K</span>
              </span>
            </button>
            {needsSetup && (
              <Link href="/settings#email" className="pill hidden border-amber-500/30 bg-amber-500/10 py-1 text-amber-300 hover:bg-amber-500/15 md:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                Finish setup
              </Link>
            )}
          </div>
        </header>

        <main id="main" tabIndex={-1} className="mx-auto focus:outline-none w-full max-w-7xl animate-fade-in px-4 py-8 sm:px-6 lg:px-8" key={path}>
          {children}
        </main>
      </div>

      <CommandPalette open={palette} onClose={() => setPalette(false)} />
    </div>
  );
}
