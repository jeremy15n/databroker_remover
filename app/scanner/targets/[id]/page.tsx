import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/data-broker-remover/db";
import { PROFILES } from "@/lib/scanner/profiles";
import { VERIFY_FILE, VERIFY_RECORD } from "@/lib/scanner/targets";
import { deleteTarget, startScan, verifyTarget } from "@/actions/data-broker-remover/scanner";
import { ErrorBanner, StatusChip, formatDate } from "@/components/app/ui";
import { ProfilePicker } from "@/components/scanner/ProfilePicker";

export const dynamic = "force-dynamic";

const REQUIRE_VERIFICATION = process.env.REQUIRE_VERIFICATION !== "false";

export default async function TargetPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const { error } = await searchParams;
  const target = await prisma.target.findUnique({
    where: { id: Number(id) },
    include: { scans: { orderBy: { id: "desc" }, include: { _count: { select: { findings: true } } } } },
  });
  if (!target) notFound();

  const attestAllowed = target.isPrivate || !REQUIRE_VERIFICATION;
  const isIpTarget = /^[\d.]+$|:/.test(target.host);
  const hostForFile = target.kind === "url" ? new URL(target.value).host : target.value;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/scanner" className="text-xs text-slate-500 hover:text-slate-300">&larr; Domain scan</Link>
          <h1 className="text-2xl font-semibold text-slate-100">{target.label || target.value}</h1>
          <p className="text-sm text-slate-400">
            {target.value} · {target.kind === "url" ? "website" : "host"}
            {target.isPrivate && " · private network"}
          </p>
        </div>
        <form action={deleteTarget}>
          <input type="hidden" name="id" value={target.id} />
          <button className="btn-secondary" type="submit">Delete target</button>
        </form>
      </div>

      <ErrorBanner error={error} />

      {!target.verifiedAt ? (
        <section className="card space-y-4">
          <h2 className="text-lg font-semibold text-slate-100">1. Prove you control this target</h2>

          {target.isPrivate ? (
            <p className="text-sm text-slate-400">
              This is a private / local address, so it can&apos;t be verified from the
              internet. Confirm below that you own it or have permission to test it.
            </p>
          ) : (
            <>
              <p className="text-sm text-slate-400">Use either method, then click Verify. It is re-checked before every scan.</p>
              <div className="grid gap-4 md:grid-cols-2">
                {!isIpTarget && (
                  <div className="space-y-2 rounded-md border border-slate-800 p-4">
                    <p className="font-medium text-slate-200">Option A: DNS TXT record</p>
                    <p className="text-xs text-slate-400">Add a TXT record at your DNS provider:</p>
                    <p className="text-xs text-slate-400">Name</p>
                    <p className="code">{VERIFY_RECORD}.{target.host}</p>
                    <p className="text-xs text-slate-400">Value</p>
                    <p className="code">{target.verifyToken}</p>
                    <p className="text-xs text-slate-500">DNS changes can take a few minutes to appear.</p>
                  </div>
                )}
                <div className="space-y-2 rounded-md border border-slate-800 p-4">
                  <p className="font-medium text-slate-200">{isIpTarget ? "Upload a file" : "Option B: upload a file"}</p>
                  <p className="text-xs text-slate-400">Serve a text file at:</p>
                  <p className="code">https://{hostForFile}{VERIFY_FILE}</p>
                  <p className="text-xs text-slate-400">containing:</p>
                  <p className="code">{target.verifyToken}</p>
                  <p className="text-xs text-slate-500">http:// also works. Redirects are not followed.</p>
                </div>
              </div>
              <form action={verifyTarget}>
                <input type="hidden" name="id" value={target.id} />
                <input type="hidden" name="mode" value="check" />
                <button className="btn-primary" type="submit">Verify</button>
              </form>
            </>
          )}

          {attestAllowed && (
            <form action={verifyTarget} className="space-y-3 border-t border-slate-800 pt-4">
              <input type="hidden" name="id" value={target.id} />
              <input type="hidden" name="mode" value="attest" />
              {!target.isPrivate && (
                <p className="text-xs text-yellow-400">
                  Ownership checks are turned off on this server (REQUIRE_VERIFICATION=false).
                </p>
              )}
              <label className="flex items-start gap-2 text-sm text-slate-300">
                <input type="checkbox" name="attest" className="mt-1" />
                I own this system or have written permission from its owner to test it.
              </label>
              <button className="btn-secondary" type="submit">Confirm</button>
            </form>
          )}
        </section>
      ) : (
        <section className="card space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-100">Run a scan</h2>
            <span className="text-xs text-emerald-400">
              Verified {formatDate(target.verifiedAt)} ({target.verifyMethod})
            </span>
          </div>
          <form action={startScan} className="space-y-4">
            <input type="hidden" name="targetId" value={target.id} />
            <ProfilePicker profiles={Object.values(PROFILES)} />
            <label className="flex items-start gap-2 text-sm text-slate-300">
              <input type="checkbox" name="authorized" className="mt-1" />
              I own this system or have written permission from its owner to test it.
            </label>
            <button className="btn-primary" type="submit">Start scan</button>
          </form>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-100">Scan history</h2>
        {target.scans.length === 0 && <p className="text-sm text-slate-500">No scans yet.</p>}
        <ul className="space-y-2">
          {target.scans.map((s) => (
            <li key={s.id}>
              <Link href={`/scanner/scans/${s.id}`} className="card flex items-center justify-between hover:border-slate-600">
                <span className="text-sm text-slate-300">
                  #{s.id} · {PROFILES[s.profile as keyof typeof PROFILES]?.name ?? s.profile} · {formatDate(s.createdAt)}
                </span>
                <span className="flex items-center gap-3 text-xs text-slate-400">
                  {s._count.findings} findings <StatusChip status={s.status} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
