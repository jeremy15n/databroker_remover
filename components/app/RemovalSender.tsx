"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendRemovalRequests, SendResult } from "@/actions/data-broker-remover/send-emails";

export function RemovalSender({ brokerCount, disabledReason }: { brokerCount: number; disabledReason?: string }) {
  const [template, setTemplate] = useState<"standard" | "gdpr">("standard");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<SendResult | null>(null);
  const router = useRouter();

  const send = async () => {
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
    { id: "standard" as const, title: "Standard", text: "Polite removal request" },
    { id: "gdpr" as const, title: "GDPR / CCPA", text: "Cites your legal rights, 30-day deadline" },
  ];

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            onClick={() => setTemplate(o.id)}
            className={`rounded-md border p-3 text-left text-sm ${
              template === o.id ? "border-emerald-500 bg-emerald-950/30" : "border-slate-700 hover:border-slate-500"
            }`}
          >
            <span className="block font-medium text-slate-100">{o.title}</span>
            <span className="text-xs text-slate-400">{o.text}</span>
          </button>
        ))}
      </div>

      {disabledReason && <p className="text-sm text-amber-300">{disabledReason}</p>}

      <button type="button" onClick={send} disabled={busy || Boolean(disabledReason)} className="btn-primary w-full">
        {busy ? `Sending to ${brokerCount} brokers... (a few minutes, keep this page open)` : `Send removal requests to ${brokerCount} brokers`}
      </button>

      {result?.success && (
        <p className="text-sm text-emerald-400">
          Sent {result.sent} requests{result.failed ? ` (${result.failed} failed, see below)` : ""}. You&apos;re CC&apos;d on
          every email; replies go to your inbox. Brokers usually respond within 30-45 days.
        </p>
      )}
      {result && !result.success && <p className="text-sm text-red-400">{result.error}</p>}
    </div>
  );
}
