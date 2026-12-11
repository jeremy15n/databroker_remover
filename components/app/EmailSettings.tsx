"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { saveEmailSettings, sendTestEmail } from "@/actions/data-broker-remover/settings";

export function EmailSettings({
  initial,
  configured,
}: {
  initial: { provider: string; user: string; host: string; port: string; from: string; replyTo: string; hasPassword: boolean };
  configured: boolean;
}) {
  const [provider, setProvider] = useState(initial.provider || "gmail");
  const [testing, setTesting] = useState(false);
  const [test, setTest] = useState<{ ok: boolean; message: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<{ ok: boolean; message: string } | null>(null);
  const [isConfigured, setIsConfigured] = useState(configured);
  const router = useRouter();

  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    setSaved(null);
    setTest(null);
    const r = await saveEmailSettings(new FormData(e.currentTarget));
    setSaved(r);
    setSaving(false);
    if (r.ok) {
      setIsConfigured(true);
      router.refresh();
    }
  };

  const runTest = async () => {
    setTesting(true);
    setTest(null);
    setTest(await sendTestEmail());
    setTesting(false);
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-2 sm:grid-cols-3">
        {[
          ["gmail", "Gmail", "Recommended. 500 emails/day."],
          ["outlook", "Outlook / Hotmail", "Microsoft accounts."],
          ["other", "Other (SMTP)", "Any provider or your own domain."],
        ].map(([id, title, text]) => (
          <button
            key={id}
            type="button"
            onClick={() => setProvider(id)}
            className={`rounded-md border p-3 text-left text-sm ${
              provider === id ? "border-emerald-500 bg-emerald-950/30" : "border-slate-700 hover:border-slate-500"
            }`}
          >
            <span className="block font-medium text-slate-100">{title}</span>
            <span className="text-xs text-slate-400">{text}</span>
          </button>
        ))}
      </div>

      {provider === "gmail" && (
        <div className="space-y-2 rounded-md border border-slate-800 bg-slate-950/60 p-4 text-sm text-slate-300">
          <p className="font-medium text-slate-100">Why does Gmail need an App Password?</p>
          <p className="text-slate-400">
            Removal requests are sent from your own Gmail so brokers treat them as genuine and their replies
            reach you. Google doesn&apos;t let apps use your normal password, so you create a separate
            16-letter <strong>App Password</strong> just for this app. Your real password is never shared, and you
            can delete the App Password any time to cut off access.
          </p>
          <ol className="list-decimal space-y-1 pl-5 text-slate-400">
            <li>
              Open{" "}
              <a className="link" href="https://myaccount.google.com/apppasswords" target="_blank" rel="noreferrer">
                myaccount.google.com/apppasswords
              </a>{" "}
              and sign in. (If Google says the page isn&apos;t available, turn on{" "}
              <a className="link" href="https://myaccount.google.com/signinoptions/twosv" target="_blank" rel="noreferrer">
                2-Step Verification
              </a>{" "}
              first.)
            </li>
            <li>Name it &quot;Privacy Toolkit&quot; and click Create.</li>
            <li>Copy the 16 letters Google shows and paste them below.</li>
          </ol>
          <p className="text-xs text-slate-500">
            Prefer not to use your main account? Create a free Gmail just for this: the requests still name your
            real email and CC you.
          </p>
        </div>
      )}

      <form onSubmit={save} className="space-y-4">
        <input type="hidden" name="provider" value={provider} />
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="label" htmlFor="smtp-user">
              {provider === "other" ? "Username" : provider === "gmail" ? "Gmail address" : "Outlook address"}
            </label>
            <input id="smtp-user" name="user" className="input" defaultValue={initial.user} placeholder="you@gmail.com" required />
          </div>
          <div>
            <label className="label" htmlFor="smtp-pass">
              {provider === "gmail" ? "App Password (16 letters)" : "Password"}
            </label>
            <input
              id="smtp-pass"
              name="pass"
              type="password"
              autoComplete="new-password"
              className="input"
              placeholder={initial.hasPassword ? "Saved - leave blank to keep" : provider === "gmail" ? "abcd efgh ijkl mnop" : ""}
            />
          </div>
          {provider === "other" && (
            <>
              <div>
                <label className="label" htmlFor="smtp-host">SMTP server</label>
                <input id="smtp-host" name="host" className="input" defaultValue={initial.host} placeholder="smtp.example.com" />
              </div>
              <div>
                <label className="label" htmlFor="smtp-port">Port</label>
                <input id="smtp-port" name="port" className="input" defaultValue={initial.port || "587"} />
              </div>
              <div>
                <label className="label" htmlFor="smtp-from">From address</label>
                <input id="smtp-from" name="from" className="input" defaultValue={initial.from} placeholder="you@yourdomain.com" />
              </div>
            </>
          )}
          <div>
            <label className="label" htmlFor="smtp-reply">Replies go to (optional)</label>
            <input id="smtp-reply" name="replyTo" className="input" defaultValue={initial.replyTo} placeholder="Same as the sending address" />
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={saving} className="btn-primary">{saving ? "Saving..." : "Save"}</button>
          <button type="button" onClick={runTest} disabled={!isConfigured || testing} className="btn-secondary">
            {testing ? "Sending..." : "Send test email"}
          </button>
        </div>
      </form>
      {saved && <p className={`text-sm ${saved.ok ? "text-emerald-400" : "text-red-400"}`}>{saved.message}</p>}
      {test && <p className={`text-sm ${test.ok ? "text-emerald-400" : "text-red-400"}`}>{test.message}</p>}
    </div>
  );
}
