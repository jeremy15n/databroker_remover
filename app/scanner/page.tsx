import Link from "next/link";
import { prisma } from "@/lib/data-broker-remover/db";
import { addTarget } from "@/actions/data-broker-remover/scanner";
import { ErrorBanner, SeverityCounts, StatusChip, formatDate } from "@/components/app/ui";

export const dynamic = "force-dynamic";

export default async function ScannerHome({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const targets = await prisma.target.findMany({
    orderBy: { createdAt: "desc" },
    include: { scans: { orderBy: { id: "desc" }, take: 1 } },
  });
  const lastScanIds = targets.flatMap((t) => t.scans.map((s) => s.id));
  const counts = await prisma.finding.groupBy({
    by: ["scanId", "severity"],
    where: { scanId: { in: lastScanIds } },
    _count: true,
  });
  const countsFor = (scanId: number) =>
    Object.fromEntries(counts.filter((c) => c.scanId === scanId).map((c) => [c.severity, c._count]));

  return (
    <div className="space-y-8">
      <section className="space-y-2">
        <h1 className="text-2xl font-semibold text-slate-100">Domain scan</h1>
        <p className="text-sm text-slate-400">
          Check websites and servers you own for known vulnerabilities and misconfigurations, using{" "}
          <a className="link" href="https://github.com/projectdiscovery/nuclei" target="_blank" rel="noreferrer">Nuclei</a> and{" "}
          <a className="link" href="https://www.zaproxy.org/" target="_blank" rel="noreferrer">OWASP ZAP</a>.{" "}
          Add a website or server you own. Public targets need a quick ownership check
          (a DNS record or a file on the site) before they can be scanned. Machines on
          your own network only need you to confirm you&apos;re allowed to scan them. Only scan systems you
          own or have written permission to test: unauthorized scanning is illegal in most countries.
        </p>
      </section>

      <form action={addTarget} className="card space-y-3">
        <ErrorBanner error={error} />
        <div className="grid gap-3 md:grid-cols-[2fr_1fr_auto]">
          <input name="target" required className="input" placeholder="https://example.com, example.com or 192.168.1.10" />
          <input name="label" className="input" placeholder="Label (optional)" />
          <button className="btn-primary" type="submit">Add target</button>
        </div>
      </form>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-100">Targets</h2>
        {targets.length === 0 && <p className="text-sm text-slate-500">No targets yet.</p>}
        <ul className="space-y-2">
          {targets.map((t) => {
            const last = t.scans[0];
            return (
              <li key={t.id}>
                <Link href={`/scanner/targets/${t.id}`} className="card flex flex-wrap items-center justify-between gap-3 hover:border-slate-600">
                  <div>
                    <p className="font-medium text-slate-100">{t.label || t.value}</p>
                    {t.label && <p className="text-xs text-slate-500">{t.value}</p>}
                    <p className="mt-1 text-xs">
                      {t.verifiedAt ? (
                        <span className="text-emerald-400">Verified ({t.verifyMethod})</span>
                      ) : (
                        <span className="text-yellow-400">Not verified</span>
                      )}
                      {t.isPrivate && <span className="text-slate-500"> · private network</span>}
                    </p>
                  </div>
                  {last ? (
                    <div className="flex flex-col items-end gap-1">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        Last scan {formatDate(last.createdAt)} <StatusChip status={last.status} />
                      </div>
                      <SeverityCounts counts={countsFor(last.id)} />
                    </div>
                  ) : (
                    <span className="text-xs text-slate-500">Never scanned</span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
