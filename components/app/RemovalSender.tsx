"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Scale, Send, Sparkles } from "lucide-react";
import { sendRemovalRequests, SendResult } from "@/actions/data-broker-remover/send-emails";
import { Callout } from "./ui";
import { ConfirmDialog } from "./forms";

export function RemovalSender({ brokerCount, disabledReason }: { brokerCount: number; disabledReason?: string }) {
  const [template, setTemplate] = useState<"standard" | "gdpr">("standard");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<SendResult | null>(null);
  const [confirming, setConfirming] = useState(false);
  const router = useRouter();

  const send = async () => {
    setConfirming(false);
    setBusy(true);
    setResult(null);
    try {
      const r = await sendRemovalRequests(template);
      setResult(r);
      if (r.success) router.refresh();
    } catch {
      setResult({ success: false, error: "Something went wrong. Check the app logs." });
    } finally {
      setBusy(false);
    }
  };

  const options = [
    { id: "standard" as const, icon: Sparkles, title: "Standard", text: "Polite removal request citing applicable privacy laws." },
    { id: "gdpr" as const, icon: Scale, title: "GDPR / CCPA", text: "Cites your legal rights explicitly, with a 30-day deadline." },
  ];

  return (
    <div className="space-y-5">
      <div>
        <p className="label">Template</p>
        <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Email template">
          {options.map((o) => {
            const active = template === o.id;
            return (
              <button
                key={o.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setTemplate(o.id)}
                className={`choice ${active ? "choice-active" : ""}`}
              >
                <span className="flex items-center gap-2">
                  <o.icon className={`h-4 w-4 ${active ? "text-brand-300" : "text-slate-500"}`} />
                  <span className="font-medium text-slate-100">{o.title}</span>
                  {active && <Check className="ml-auto h-4 w-4 text-brand-300" />}
                </span>
                <span className="mt-1.5 block text-xs leading-relaxed text-slate-400">{o.text}</span>
              </button>
            );
          })}
        </div>
      </div>

      {disabledReason && <Callout tone="warning" title={disabledReason} />}

      <button type="button" onClick={() => setConfirming(true)} disabled={busy || Boolean(disabledReason)} className="btn-primary h-11 w-full text-sm">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        {busy ? `Sending to ${brokerCount} brokers... keep this page open` : `Send removal requests to ${brokerCount} brokers`}
      </button>

      <ConfirmDialog
        open={confirming}
        tone="primary"
        title={`Email ${brokerCount} data brokers?`}
        description={
          <>
            This sends a {template === "gdpr" ? "GDPR / CCPA" : "standard"} deletion request from your email account to{" "}
            {brokerCount} brokers, with you CC&apos;d on each. Sent emails can&apos;t be recalled, and you can send again only
            after the response window ends.
          </>
        }
        confirmLabel={`Send ${brokerCount} requests`}
        onCancel={() => setConfirming(false)}
        onConfirm={send}
      />

      {result?.success && (
        <Callout tone="success" title={`Sent ${result.sent} requests${result.failed ? ` (${result.failed} failed, see tracking)` : ""}`}>
          You&apos;re CC&apos;d on every email; replies go to your inbox. Brokers usually respond within 30-45 days.
        </Callout>
      )}
      {result && !result.success && <Callout tone="danger" title={result.error} />}
    </div>
  );
}
