import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, ChevronRight, FileText, History, Network, Play, ShieldQuestion, Trash2 } from "lucide-react";
import { prisma } from "@/lib/data-broker-remover/db";
import { PROFILES } from "@/lib/scanner/profiles";
import { VERIFY_FILE, VERIFY_RECORD } from "@/lib/scanner/targets";
import { deleteTarget, startScan, verifyTarget } from "@/actions/data-broker-remover/scanner";
import { Callout, EmptyState, ErrorBanner, PageHeader, Panel, Pill, StatusChip, formatDate } from "@/components/app/ui";
import { ProfilePicker } from "@/components/scanner/ProfilePicker";
import { ConfirmSubmit, SubmitButton } from "@/components/app/forms";

export const dynamic = "force-dynamic";
export const metadata = { title: "Scan target" };

const REQUIRE_VERIFICATION = process.env.REQUIRE_VERIFICATION !== "false";

function CodeRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-1">
      <p className="text-[11px] font-medium text-slate-500">{label}</p>
      <p className="code block">{value}</p>
    </div>
  );
}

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
    <div className="space-y-8">
      <PageHeader
        back={{ href: "/scanner", label: "Domain scan" }}
        title={target.label || target.value}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-slate-400">{target.value}</span>
            <Pill>{target.kind === "url" ? "Website" : "Host"}</Pill>
            {target.isPrivate && <Pill>Private network</Pill>}
            {target.verifiedAt ? <Pill tone="good" dot>Verified</Pill> : <Pill tone="warning" dot>Unverified</Pill>}
          </span>
        }
        actions={
          <form action={deleteTarget}>
            <input type="hidden" name="id" value={target.id} />
            <ConfirmSubmit
              title="Delete this target?"
              description={<>This removes <span className="text-slate-200">{target.label || target.value}</span> and all {target.scans.length} of its scans and findings. It can&apos;t be undone.</>}
              confirmLabel="Delete target"
              pendingText="Deleting"
            >
              <Trash2 className="h-4 w-4" /> Delete target
            </ConfirmSubmit>
          </form>
        }
      />

      <ErrorBanner error={error} />

      {!target.verifiedAt ? (
        <Panel title="Prove you control this target" icon={ShieldQuestion} description={target.isPrivate ? undefined : "Use either method, then click Verify. It is re-checked before every scan."}>
          <div className="space-y-5">
            {target.isPrivate ? (
              <p className="text-sm text-slate-400">
                This is a private / local address, so it can&apos;t be verified from the internet. Confirm below that you own it
                or have permission to test it.
              </p>
            ) : (
              <>
                <div className="grid gap-4 md:grid-cols-2">
                  {!isIpTarget && (
                    <div className="space-y-3 rounded-lg border border-line bg-canvas/40 p-4">
                      <p className="flex items-center gap-2 text-sm font-medium text-slate-100">
                        <Network className="h-4 w-4 text-brand-300" /> Option A: DNS TXT record
                      </p>
                      <CodeRow label="Name" value={`${VERIFY_RECORD}.${target.host}`} />
                      <CodeRow label="Value" value={target.verifyToken} />
                      <p className="text-xs text-slate-500">DNS changes can take a few minutes to appear.</p>
                    </div>
                  )}
                  <div className="space-y-3 rounded-lg border border-line bg-canvas/40 p-4">
                    <p className="flex items-center gap-2 text-sm font-medium text-slate-100">
                      <FileText className="h-4 w-4 text-brand-300" /> {isIpTarget ? "Upload a file" : "Option B: upload a file"}
                    </p>
                    <CodeRow label="Serve a text file at" value={`https://${hostForFile}${VERIFY_FILE}`} />
                    <CodeRow label="Containing" value={target.verifyToken} />
                    <p className="text-xs text-slate-500">http:// also works. Redirects are not followed.</p>
                  </div>
                </div>
                <form action={verifyTarget}>
                  <input type="hidden" name="id" value={target.id} />
                  <input type="hidden" name="mode" value="check" />
                  <SubmitButton pendingText="Checking">
                    <BadgeCheck className="h-4 w-4" /> Verify
                  </SubmitButton>
                </form>
              </>
            )}

            {attestAllowed && (
              <form action={verifyTarget} className="space-y-3 border-t border-line pt-5">
                <input type="hidden" name="id" value={target.id} />
                <input type="hidden" name="mode" value="attest" />
                {!target.isPrivate && <Callout tone="warning" title="Ownership checks are turned off on this server (REQUIRE_VERIFICATION=false)." />}
                <label className="flex items-start gap-3 text-sm text-slate-300">
                  <input type="checkbox" name="attest" className="checkbox" />
                  I own this system or have written permission from its owner to test it.
                </label>
                <SubmitButton className="btn-secondary" pendingText="Confirming">Confirm</SubmitButton>
              </form>
            )}
          </div>
        </Panel>
      ) : (
        <Panel
          title="Run a scan"
          icon={Play}
          actions={<span className="font-mono text-xs text-emerald-400">Verified {formatDate(target.verifiedAt)} ({target.verifyMethod})</span>}
        >
          <form action={startScan} className="space-y-5">
            <input type="hidden" name="targetId" value={target.id} />
            <ProfilePicker profiles={Object.values(PROFILES)} />
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
              <label className="flex items-start gap-3 text-sm text-slate-300">
                <input type="checkbox" name="authorized" className="checkbox" />
                I own this system or have written permission from its owner to test it.
              </label>
              <SubmitButton pendingText="Starting">
                <Play className="h-4 w-4" /> Start scan
              </SubmitButton>
            </div>
          </form>
        </Panel>
      )}

      <Panel title="Scan history" icon={History} bodyClassName="" actions={<span className="font-mono text-xs text-slate-500">{target.scans.length} scans</span>}>
        {target.scans.length === 0 ? (
          <div className="p-5">
            <EmptyState icon={History} title="No scans yet" description="Results from each scan will be listed here." />
          </div>
        ) : (
          <ul className="divide-line">
            {target.scans.map((s) => (
              <li key={s.id}>
                <Link href={`/scanner/scans/${s.id}`} className="group flex flex-wrap items-center gap-4 px-5 py-3.5 transition-colors hover:bg-white/[0.02]">
                  <span className="font-mono text-sm text-slate-400">#{s.id}</span>
                  <span className="text-sm text-slate-200">{PROFILES[s.profile as keyof typeof PROFILES]?.name ?? s.profile}</span>
                  <span className="font-mono text-xs text-slate-500">{formatDate(s.createdAt)}</span>
                  <span className="ml-auto flex items-center gap-3 text-xs text-slate-400">
                    <span className="font-mono tabular-nums">{s._count.findings} findings</span>
                    <StatusChip status={s.status} />
                    <ChevronRight className="h-4 w-4 text-slate-600 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-300" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
