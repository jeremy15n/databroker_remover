import { redirect } from "next/navigation";
import { prisma } from "@/lib/data-broker-remover/db";
import { getProfile } from "@/lib/data-broker-remover/profile";
import { ListingRow } from "@/components/app/ListingRow";

export const dynamic = "force-dynamic";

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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-100">People-search sites</h1>
        <p className="text-sm text-slate-400">
          These sites publish names, addresses, phone numbers and relatives to anyone who searches.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-5">
        {[
          ["Listed", count("listed"), "text-orange-300"],
          ["Opt-out sent", count("opt-out-sent"), "text-sky-300"],
          ["Removed", count("removed"), "text-emerald-300"],
          ["Not listed", count("not-listed"), "text-emerald-300"],
          ["Not checked", count("unchecked"), "text-slate-300"],
        ].map(([label, value, style]) => (
          <div key={label as string} className="card">
            <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
            <p className={`text-2xl font-semibold ${style}`}>{value}</p>
          </div>
        ))}
      </div>

      <details className="card" open={count("unchecked") === rows.length}>
        <summary className="cursor-pointer font-medium text-slate-100">How this works (2 minutes per site)</summary>
        <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-slate-400">
          <li>
            <strong className="text-slate-300">Check:</strong> opens a Google search of that site for{" "}
            {quoted}{where && ` in ${where}`}. If a result shows your listing, open it and copy its web
            address. (Or use <em>Site</em> to search the site directly.)
          </li>
          <li>Set the status to <strong className="text-slate-300">Listed</strong> or <strong className="text-slate-300">Not listed</strong>.</li>
          <li>
            <strong className="text-slate-300">Opt out:</strong> opens that site&apos;s removal form. Most ask for the listing
            address and an email to confirm. Then set the status to <strong className="text-slate-300">Opt-out sent</strong>.
          </li>
          <li>Re-check after 1-2 weeks and mark it <strong className="text-slate-300">Removed</strong>. Sites re-add people, so check again every few months.</li>
        </ol>
        <p className="mt-3 text-xs text-slate-500">
          Tip: use a secondary email address for opt-out confirmations. These sites block automated
          lookups, which is why each check is a click rather than done for you.
        </p>
      </details>

      <ul className="space-y-2">
        {rows.map((r) => (
          <ListingRow
            key={r.id}
            brokerId={r.id}
            name={r.name}
            searchUrl={r.searchUrl}
            siteUrl={r.siteUrl}
            optOutUrl={r.optOutUrl}
            status={r.status}
            updated={r.updated}
          />
        ))}
      </ul>
    </div>
  );
}
