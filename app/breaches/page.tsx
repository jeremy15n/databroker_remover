import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronDown, Database, KeyRound, RefreshCw, ShieldAlert, ShieldCheck, Users } from "lucide-react";
import { getProfile } from "@/lib/data-broker-remover/profile";
import { Breach, lookupBreaches } from "@/lib/data-broker-remover/breaches";
import { refreshBreaches } from "@/actions/data-broker-remover/breaches";
import { PasswordCheck } from "@/components/app/PasswordCheck";
import { SubmitButton } from "@/components/app/forms";
import { Callout, ErrorBanner, PageHeader, Panel, SEVERITY_FILL, SeverityBadge, StatCard } from "@/components/app/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Breaches" };

function severityOf(b: Breach): "critical" | "high" | "medium" {
  if (b.passwordRisk === "plaintext" || b.passwordRisk === "weak-hash") return "critical";
  if (b.exposesPasswords) return "high";
  return "medium";
}

const RISK_TEXT: Record<string, string> = {
  plaintext: "Passwords were stored in plain text",
  "weak-hash": "Passwords were weakly protected (easy to crack)",
  "strong-hash": "Passwords were strongly hashed",
  unknown: "Passwords were exposed (protection unknown)",
  none: "",
};

const STEPS = [
  "Change the password for every site below where you still have an account, starting with the critical ones.",
  "Change it anywhere else you reused the same password. A password manager makes this painless.",
  "Turn on two-factor sign-in (2FA) for your email, bank and social accounts.",
  "Be suspicious of emails that mention these services: breached data fuels phishing.",
];

export default async function BreachesPage() {
  const profile = await getProfile();
  if (!profile) redirect("/");
  const result = await lookupBreaches(profile.email);

  const breaches = result.ok ? result.breaches : [];
  const critical = breaches.filter((b) => severityOf(b) === "critical").length;
  const withPasswords = breaches.filter((b) => b.exposesPasswords).length;
  const records = breaches.reduce((n, b) => n + (b.records || 0), 0);

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Monitor"
        title="Data breaches"
        description={<>Known breaches that include <span className="text-slate-200">{profile.email}</span>.</>}
        actions={
          <form action={refreshBreaches}>
            <SubmitButton className="btn-secondary" pendingText="Checking">
              <RefreshCw className="h-4 w-4" /> Check again
            </SubmitButton>
          </form>
        }
      />

      {!result.ok && <ErrorBanner error={result.message} />}

      {result.ok && (
        <>
          <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Breaches" icon={Database} tone={breaches.length ? "critical" : "good"} value={breaches.length} sub="Containing your email" />
            <StatCard label="Crackable passwords" icon={ShieldAlert} tone={critical ? "critical" : "neutral"} value={critical} sub="Plain text or weak hash" />
            <StatCard label="Passwords exposed" icon={KeyRound} tone={withPasswords ? "serious" : "neutral"} value={withPasswords} sub="Any password data" />
            <StatCard
              label="Accounts affected"
              icon={Users}
              value={records ? Intl.NumberFormat("en", { notation: "compact" }).format(records) : "–"}
              sub="Across these breaches"
            />
          </section>

          {breaches.length === 0 ? (
            <Callout tone="success" icon={ShieldCheck} title="Good news: this email isn't in any known breach." />
          ) : (
            <div className="grid gap-4 lg:grid-cols-3">
              <section className="space-y-2 lg:col-span-2">
                <div className="flex items-center justify-between px-1 pb-1">
                  <h2 className="text-sm font-semibold text-white">Breach timeline</h2>
                  <span className="font-mono text-xs text-slate-500">{breaches.length} records</span>
                </div>
                <ul className="space-y-2">
                  {breaches.map((b, i) => {
                    const sev = severityOf(b);
                    return (
                      <li key={`${b.name}-${i}`}>
                        <details className="group panel relative" open={sev === "critical"}>
                          <span className={`absolute inset-y-3 left-0 w-0.5 rounded-full ${SEVERITY_FILL[sev]}`} />
                          <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 px-5 py-4 transition-colors hover:bg-white/[0.02]">
                            <SeverityBadge severity={sev} />
                            <span className="font-medium text-slate-100">{b.name}</span>
                            <span className="font-mono text-xs text-slate-500">
                              {b.domain && `${b.domain} · `}
                              {b.date}
                              {b.records > 0 && ` · ${b.records.toLocaleString()} accounts`}
                            </span>
                            <ChevronDown className="ml-auto h-4 w-4 text-slate-500 transition-transform group-open:rotate-180" />
                          </summary>
                          <div className="space-y-3 border-t border-line px-5 py-4 text-sm">
                            {b.exposesPasswords && (
                              <p className="flex items-center gap-2 text-orange-300">
                                <KeyRound className="h-3.5 w-3.5" /> {RISK_TEXT[b.passwordRisk]}
                              </p>
                            )}
                            <div className="flex flex-wrap gap-1.5">
                              {b.dataClasses.map((d) => (
                                <span key={d} className="rounded-md border border-line bg-canvas/60 px-2 py-0.5 text-xs text-slate-400">{d}</span>
                              ))}
                            </div>
                            {b.description && <p className="leading-relaxed text-slate-400">{b.description}</p>}
                          </div>
                        </details>
                      </li>
                    );
                  })}
                </ul>
              </section>

              <aside className="space-y-4">
                <Panel title="Response playbook" icon={ShieldCheck} description={`Found in ${breaches.length} breach${breaches.length === 1 ? "" : "es"}`}>
                  <ol className="space-y-3">
                    {STEPS.map((s, i) => (
                      <li key={i} className="flex gap-3 text-sm text-slate-400">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-line-strong font-mono text-[10px] text-slate-300">
                          {i + 1}
                        </span>
                        <span className="leading-relaxed">{s}</span>
                      </li>
                    ))}
                  </ol>
                </Panel>
              </aside>
            </div>
          )}

          <p className="text-xs text-slate-500">
            Checked {new Date(result.checkedAt).toISOString().slice(0, 16).replace("T", " ")} UTC using{" "}
            {result.source === "hibp" ? (
              <a className="link" href="https://haveibeenpwned.com/" target="_blank" rel="noreferrer">Have I Been Pwned</a>
            ) : (
              <>
                <a className="link" href="https://xposedornot.com/" target="_blank" rel="noreferrer">XposedOrNot</a> (free). For
                more complete results add a Have I Been Pwned key on the <Link href="/settings#breaches" className="link">Settings</Link> page.
              </>
            )}
          </p>
        </>
      )}

      <Panel
        title="Is a password leaked?"
        icon={KeyRound}
        description="Your password never leaves this browser: it's hashed here and only the first 5 characters of the hash are looked up (Have I Been Pwned's k-anonymity method)."
      >
        <PasswordCheck />
      </Panel>
    </div>
  );
}
