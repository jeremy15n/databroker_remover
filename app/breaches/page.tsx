import Link from "next/link";
import { redirect } from "next/navigation";
import { getProfile } from "@/lib/data-broker-remover/profile";
import { Breach, lookupBreaches } from "@/lib/data-broker-remover/breaches";
import { refreshBreaches } from "@/actions/data-broker-remover/breaches";
import { PasswordCheck } from "@/components/app/PasswordCheck";
import { ErrorBanner, SeverityBadge } from "@/components/app/ui";

export const dynamic = "force-dynamic";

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

export default async function BreachesPage() {
  const profile = await getProfile();
  if (!profile) redirect("/");
  const result = await lookupBreaches(profile.email);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-100">Data breaches</h1>
          <p className="text-sm text-slate-400">Known breaches that include {profile.email}.</p>
        </div>
        <form action={refreshBreaches}>
          <button className="btn-secondary" type="submit">Check again</button>
        </form>
      </div>

      {!result.ok && <ErrorBanner error={result.message} />}

      {result.ok && (
        <>
          {result.breaches.length === 0 ? (
            <div className="card text-emerald-400">Good news: this email isn&apos;t in any known breach.</div>
          ) : (
            <div className="card space-y-2">
              <p className="text-slate-200">
                Found in <strong>{result.breaches.length}</strong> breach{result.breaches.length === 1 ? "" : "es"}.
              </p>
              <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-400">
                <li>Change the password for every site below where you still have an account, starting with the red ones.</li>
                <li>Change it anywhere else you reused the same password. A password manager makes this painless.</li>
                <li>Turn on two-factor sign-in (2FA) for your email, bank and social accounts.</li>
                <li>Be suspicious of emails that mention these services: breached data fuels phishing.</li>
              </ol>
            </div>
          )}

          <ul className="space-y-2">
            {result.breaches.map((b, i) => (
              <li key={`${b.name}-${i}`}>
                <details className="card" open={severityOf(b) === "critical"}>
                  <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3">
                    <SeverityBadge severity={severityOf(b)} />
                    <span className="font-medium text-slate-100">{b.name}</span>
                    <span className="text-xs text-slate-500">
                      {b.domain && `${b.domain} · `}
                      {b.date}
                      {b.records > 0 && ` · ${b.records.toLocaleString()} accounts`}
                    </span>
                  </summary>
                  <div className="mt-3 space-y-2 text-sm">
                    {b.exposesPasswords && <p className="text-orange-300">{RISK_TEXT[b.passwordRisk]}</p>}
                    <p className="text-slate-400">
                      <span className="text-slate-500">Exposed: </span>
                      {b.dataClasses.join(", ")}
                    </p>
                    {b.description && <p className="text-slate-400">{b.description}</p>}
                  </div>
                </details>
              </li>
            ))}
          </ul>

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

      <section className="card space-y-3">
        <h2 className="text-lg font-semibold text-slate-100">Is a password leaked?</h2>
        <p className="text-sm text-slate-400">
          Your password never leaves this browser: it&apos;s hashed here and only the first 5
          characters of the hash are looked up (Have I Been Pwned&apos;s k-anonymity method).
        </p>
        <PasswordCheck />
      </section>
    </div>
  );
}
