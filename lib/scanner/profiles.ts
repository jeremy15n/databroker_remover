export type ProfileId = "quick" | "standard" | "full";

export interface Profile {
  id: ProfileId;
  name: string;
  summary: string;
  intrusive: boolean;
  nucleiSeverities: string;
  zapSpider: boolean;
  zapActive: boolean;
}

export const PROFILES: Record<ProfileId, Profile> = {
  quick: {
    id: "quick",
    name: "Quick",
    summary:
      "Nuclei checks for critical, high and medium issues. Non-intrusive templates only. Usually a few minutes.",
    intrusive: false,
    nucleiSeverities: "critical,high,medium",
    zapSpider: false,
    zapActive: false,
  },
  standard: {
    id: "standard",
    name: "Standard",
    summary:
      "All non-intrusive Nuclei templates, plus a ZAP crawl and passive scan of the website (headers, cookies, info leaks). Safe for production.",
    intrusive: false,
    nucleiSeverities: "critical,high,medium,low,info",
    zapSpider: true,
    zapActive: false,
  },
  full: {
    id: "full",
    name: "Full (active)",
    summary:
      "Standard plus a ZAP active scan, which sends attack payloads (SQL injection, XSS, ...) to every form and parameter it finds. It can create junk data or break things: use on test or staging systems.",
    intrusive: true,
    nucleiSeverities: "critical,high,medium,low,info",
    zapSpider: true,
    zapActive: true,
  },
};

export const SEVERITY_ORDER = ["critical", "high", "medium", "low", "info"] as const;

export const SEVERITY_STYLE: Record<string, string> = {
  critical: "bg-red-600 text-white",
  high: "bg-orange-500 text-white",
  medium: "bg-yellow-400 text-slate-900",
  low: "bg-sky-500 text-white",
  info: "bg-slate-500 text-white",
};
