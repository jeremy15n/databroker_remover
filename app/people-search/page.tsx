import { redirect } from "next/navigation";
import { CheckCircle2, ChevronDown, Clock, EyeOff, HelpCircle, UserX } from "lucide-react";
import { prisma } from "@/lib/data-broker-remover/db";
import { getProfile } from "@/lib/data-broker-remover/profile";
import { ListingTable } from "@/components/app/ListingRow";
import { PageHeader, StatCard } from "@/components/app/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "People search" };

const ORDER: Record<string, number> = { listed: 0, unchecked: 1, "opt-out-sent": 2, "not-listed": 3, removed: 4 };

export default async function PeopleSearchPage() {
  const profile = await getProfile();
  if (!profile) redirect("/");

  const sites = await prisma.broker.findMany({
    where: { active: true, category: "people-search", webFormUrl: { not: null } },
    include: { listing: true },
    orderBy: { name: "asc" },
  });

  const where = [profile.city, profile.state].filter(Boolean).join(" ");
  const quoted = `"${profile.fullName.trim()}"`;
  const rows = sites
    .map((s) => {
      const domain = s.searchDomain ?? new URL(s.webFormUrl!).hostname.replace(/^www\./, "");
      const q = `${quoted}${where ? ` ${where}` : ""} site:${domain}`;
      return {
        id: s.id,
        name: s.name,
        searchUrl: `https://www.google.com/search?q=${encodeURIComponent(q)}`,
        siteUrl: `https://${domain}`,
        optOutUrl: s.webFormUrl!,
        status: s.listing?.status ?? "unchecked",
        updated: s.listing ? s.listing.updatedAt.toISOString().slice(0, 10) : null,
      };
    })
    .sort((a, b) => ORDER[a.status] - ORDER[b.status] || a.name.localeCompare(b.name));

  const count = (st: string) => rows.filter((r) => r.status === st).length;

  const steps = [
    {
      title: "Check",
      text: (
        <>
          Opens a Google search of that site for {quoted}
          {where && ` in ${where}`}. If a result shows your listing, open it and copy its address. (Or use <em>Site</em> to
          search the site directly.)
        </>
      ),
    },
    { title: "Set status", text: <>Mark it <strong className="text-slate-300">Listed</strong> or <strong className="text-slate-300">Not listed</strong>.</> },
    {
      title: "Opt out",
      text: (
        <>
          Opens that site&apos;s removal form. Most ask for the listing address and an email to confirm. Then mark it{" "}
          <strong className="text-slate-300">Opt-out sent</strong>.
        </>
      ),
    },
    { title: "Verify", text: <>Re-check after 1-2 weeks and mark it <strong className="text-slate-300">Removed</strong>. Sites re-add people, so check again every few months.</> },
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Remediate"
        title="People-search sites"
        description="These sites publish names, addresses, phone numbers and relatives to anyone who searches. Find your listings and opt out."
      />

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Listed" icon={EyeOff} tone={count("listed") ? "serious" : "neutral"} value={count("listed")} sub="Publicly visible" />
        <StatCard label="Opt-out sent" icon={Clock} tone="info" value={count("opt-out-sent")} sub="Awaiting removal" />
        <StatCard label="Removed or clear" icon={CheckCircle2} tone="good" value={count("removed") + count("not-listed")} sub={`${count("removed")} removed · ${count("not-listed")} not listed`} />
        <StatCard label="Not checked" icon={HelpCircle} value={count("unchecked")} sub={`of ${rows.length} sites`} />
      </section>

      <details className="group panel" open={count("unchecked") === rows.length}>
        <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-4">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface-raised text-slate-300">
            <UserX className="h-4 w-4" />
          </span>
          <span className="flex-1">
            <span className="block text-sm font-semibold text-slate-100">How this works</span>
            <span className="block text-xs text-slate-500">About 2 minutes per site</span>
          </span>
          <ChevronDown className="h-4 w-4 text-slate-500 transition-transform group-open:rotate-180" />
        </summary>
        <div className="border-t border-line p-5">
          <ol className="grid gap-4 md:grid-cols-4">
            {steps.map((s, i) => (
              <li key={s.title} className="rounded-lg border border-line bg-canvas/40 p-4">
                <span className="font-mono text-xs text-brand-300">0{i + 1}</span>
                <p className="mt-1 text-sm font-medium text-slate-100">{s.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">{s.text}</p>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-xs text-slate-500">
            Tip: use a secondary email address for opt-out confirmations. These sites block automated lookups, which is
            why each check is a click rather than done for you.
          </p>
        </div>
      </details>

      <ListingTable rows={rows} />
    </div>
  );
}
