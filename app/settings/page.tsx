import { getProfile } from "@/lib/data-broker-remover/profile";
import { getSettings, getSmtpConfig } from "@/lib/data-broker-remover/settings";
import { saveHibpKey } from "@/actions/data-broker-remover/settings";
import { deleteAllData } from "@/actions/data-broker-remover/profile";
import { ProfileForm } from "@/components/app/ProfileForm";
import { EmailSettings } from "@/components/app/EmailSettings";
import { ErrorBanner, Notice } from "@/components/app/ui";

export const dynamic = "force-dynamic";

const SAVED: Record<string, string> = {
  "1": "My info saved.",
  email: "Email settings saved. Send a test email to make sure they work.",
  hibp: "Breach lookup setting saved.",
};

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; saved?: string }>;
}) {
  const { error, saved } = await searchParams;
  const [profile, settings, smtp] = await Promise.all([getProfile(), getSettings(), getSmtpConfig()]);

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-semibold text-slate-100">Settings</h1>
      <ErrorBanner error={error} />
      {saved && SAVED[saved] && <Notice>{SAVED[saved]}</Notice>}

      <section id="email" className="card space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-100">Email sending</h2>
          <span className={`text-xs ${smtp ? "text-emerald-400" : "text-amber-300"}`}>
            {smtp ? `Connected: ${smtp.user}` : "Not set up"}
          </span>
        </div>
        <p className="text-sm text-slate-400">Needed only to send removal requests. All the checks work without it.</p>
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
      </section>

      <section id="me" className="card space-y-4">
        <h2 className="text-lg font-semibold text-slate-100">My info</h2>
        <ProfileForm profile={profile} returnTo="/settings" />
      </section>

      <section id="breaches" className="card space-y-3">
        <h2 className="text-lg font-semibold text-slate-100">Breach lookup</h2>
        <p className="text-sm text-slate-400">
          Breach checks use the free{" "}
          <a className="link" href="https://xposedornot.com/" target="_blank" rel="noreferrer">XposedOrNot</a> service by default.
          For Have I Been Pwned&apos;s database instead, add a{" "}
          <a className="link" href="https://haveibeenpwned.com/API/Key" target="_blank" rel="noreferrer">paid API key</a>.
        </p>
        <form action={saveHibpKey} className="flex gap-3">
          <input
            name="hibpKey"
            type="password"
            className="input"
            placeholder={settings.hibp_api_key ? "Key saved - paste a new one or leave empty to remove" : "Have I Been Pwned API key (optional)"}
          />
          <button type="submit" className="btn-secondary shrink-0">Save</button>
        </form>
      </section>

      <section className="card space-y-3 border-red-900">
        <h2 className="text-lg font-semibold text-slate-100">Delete my data</h2>
        <p className="text-sm text-slate-400">
          Removes My info, breach results, people-search statuses, removal history, deep-search results and
          email settings from this app. Domain-scan targets are kept.
        </p>
        <form action={deleteAllData}>
          <button type="submit" className="btn-danger">Delete all my data</button>
        </form>
      </section>
    </div>
  );
}
