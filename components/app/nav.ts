import type { LucideIcon } from "lucide-react";
import {
  Globe,
  KeyRound,
  LayoutDashboard,
  MailX,
  Radar,
  Settings,
  UserSearch,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  description: string;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAV: NavGroup[] = [
  {
    label: "Monitor",
    items: [
      { href: "/", label: "Overview", icon: LayoutDashboard, description: "Exposure score and what to fix next" },
      { href: "/breaches", label: "Breaches", icon: KeyRound, description: "Leaked accounts and password checks" },
      { href: "/deep-search", label: "Deep search", icon: Radar, description: "OSINT sweep of public sources" },
    ],
  },
  {
    label: "Remediate",
    items: [
      { href: "/people-search", label: "People search", icon: UserSearch, description: "Find and opt out of listing sites" },
      { href: "/removal", label: "Removal requests", icon: MailX, description: "Email data brokers to delete your data" },
    ],
  },
  {
    label: "Attack surface",
    items: [{ href: "/scanner", label: "Domain scan", icon: Globe, description: "Vulnerability scans for sites you own" }],
  },
  {
    label: "System",
    items: [{ href: "/settings", label: "Settings", icon: Settings, description: "Email sending, my info, data" }],
  },
];

export const NAV_ITEMS = NAV.flatMap((g) => g.items.map((i) => ({ ...i, group: g.label })));

export function isActive(href: string, path: string): boolean {
  return href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`);
}

export function currentNav(path: string) {
  return NAV_ITEMS.find((i) => isActive(i.href, path));
}
