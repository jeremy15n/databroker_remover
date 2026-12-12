import { AlertOctagon, Database, KeyRound, Mail, UserRound } from "lucide-react";
import { getProfile } from "@/lib/data-broker-remover/profile";
import { getSettings, getSmtpConfig } from "@/lib/data-broker-remover/settings";
import { saveHibpKey } from "@/actions/data-broker-remover/settings";
import { deleteAllData } from "@/actions/data-broker-remover/profile";
import { ProfileForm } from "@/components/app/ProfileForm";
import { EmailSettings } from "@/components/app/EmailSettings";
import { SubmitButton, ConfirmSubmit } from "@/components/app/forms";
import { ErrorBanner, Notice, PageHeader, Panel, Pill } from "@/components/app/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Settings" };

const SAVED: Record<string, string> = {
  "1": "My info saved.",
  email: "Email settings saved. Send a test email to make sure they work.",
  hibp: "Breach lookup setting saved.",
};

const SECTIONS = [
  { id: "email", label: "Email sending", icon: Mail },
  { id: "me", label: "My info", icon: UserRound },
  { id: "breaches", label: "Breach lookup", icon: KeyRound },
  { id: "data", label: "Delete my data", icon: AlertOctagon },
];

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; saved?: string }>;
}) {
  const { error, saved } = await searchParams;
  const [profile, settings, smtp] = await Promise.all([getProfile(), getSettings(), getSmtpConfig()]);

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="System" title="Settings" description="Email sending, your details and the data this app keeps." />

      <div className="grid gap-8 lg:grid-cols-[200px_minmax(0,1fr)]">
        <nav aria-label="Settings sections" className="hidden lg:block">
          <ul className="sticky top-24 space-y-0.5">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-400 transition-colors hover:bg-white/[0.03] hover:text-slate-100">
                  <s.icon className="h-4 w-4 text-slate-500" />
                  {s.label}
                  {s.id === "email" && !smtp && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-amber-400" aria-label="Setup needed" />}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="min-w-0 space-y-6">
          <ErrorBanner error={error} />
          {saved && SAVED[saved] && <Notice>{SAVED[saved]}</Notice>}

          <Panel
            id="email"
            title="Email sending"
            icon={Mail}
            description="Needed only to send removal requests. All the checks work without it."
            actions={smtp ? <Pill tone="good" dot>Connected: {smtp.user}</Pill> : <Pill tone="warning" dot>Not set up</Pill>}
          >
            <EmailSettings
              configured={Boolean(smtp)}
              initial={{
                provider: settings.smtp_provider || (settings.smtp_host === "smtp.gmail.com" ? "gmail" : settings.smtp_host ? "other" : "gmail"),
                user: settings.smtp_user,
                host: settings.smtp_host,
                port: settings.smtp_port,
                from: settings.smtp_from,
                replyTo: settings.reply_to,
                hasPassword: Boolean(settings.smtp_pass),
              }}
            />
          </Panel>

          <Panel id="me" title="My info" icon={UserRound} description="Used to fill in removal requests and people-search checks.">
            <ProfileForm profile={profile} returnTo="/settings" />
          </Panel>

          <Panel
            id="breaches"
            title="Breach lookup"
            icon={KeyRound}
            actions={settings.hibp_api_key ? <Pill tone="brand" dot>Have I Been Pwned</Pill> : <Pill>XposedOrNot (free)</Pill>}
            description={
              <>
                Breach checks use the free{" "}
                <a className="link" href="https://xposedornot.com/" target="_blank" rel="noreferrer">XposedOrNot</a> service by default.
                For Have I Been Pwned&apos;s database instead, add a{" "}
                <a className="link" href="https://haveibeenpwned.com/API/Key" target="_blank" rel="noreferrer">paid API key</a>.
              </>
            }
          >
            <form action={saveHibpKey} className="flex gap-2">
              <input
                name="hibpKey"
                type="password"
                className="input font-mono"
                aria-label="Have I Been Pwned API key"
                placeholder={settings.hibp_api_key ? "Key saved - paste a new one or leave empty to remove" : "Have I Been Pwned API key (optional)"}
              />
              <SubmitButton className="btn-secondary h-10 shrink-0" pendingText="Saving">Save</SubmitButton>
            </form>
          </Panel>

          <section id="data" className="scroll-mt-24 overflow-hidden rounded-xl border border-red-500/25 bg-red-500/[0.03]">
            <div className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div className="flex min-w-0 items-start gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-red-500/25 bg-red-500/10 text-red-300">
                  <Database className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-sm font-semibold text-red-200">Delete my data</h2>
                  <p className="mt-0.5 max-w-xl text-xs leading-relaxed text-slate-400">
                    Removes My info, breach results, people-search statuses, removal history, deep-search results and email
                    settings from this app. Domain-scan targets are kept.
                  </p>
                </div>
              </div>
              <form action={deleteAllData}>
                <ConfirmSubmit
                  title="Delete all your data?"
                  description="This permanently removes My info, breach results, people-search statuses, removal history, deep-search results and email settings from this app. It can't be undone."
                  confirmLabel="Delete everything"
                  pendingText="Deleting"
                >
                  Delete all my data
                </ConfirmSubmit>
              </form>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
