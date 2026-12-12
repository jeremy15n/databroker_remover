"use client";

import { useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { passwordRange } from "@/actions/data-broker-remover/breaches";
import { Callout } from "./ui";

async function sha1Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
}

/** Pwned Passwords check. The password never leaves the browser (k-anonymity). */
export function PasswordCheck() {
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [count, setCount] = useState<number | null>(null);
  const [error, setError] = useState("");

  const check = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) return;
    setBusy(true);
    setError("");
    setCount(null);
    try {
      const hash = await sha1Hex(password);
      const res = await passwordRange(hash.slice(0, 5));
      if (!res.ok) {
        setError(res.error);
        return;
      }
      const suffix = hash.slice(5);
      let n = 0;
      for (const line of res.body.split("\n")) {
        const [s, c] = line.trim().split(":");
        if (s === suffix) n = parseInt(c, 10) || 0;
      }
      setCount(n);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
      setPassword("");
    }
  };

  return (
    <div className="space-y-3">
      <form onSubmit={check} className="flex gap-2">
        <div className="relative flex-1">
          <input
            type={show ? "text" : "password"}
            autoComplete="off"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Type a password to check"
            className="input pr-10 font-mono"
            aria-label="Password to check"
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-slate-500 hover:text-slate-300"
            aria-label={show ? "Hide password" : "Show password"}
          >
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        <button type="submit" disabled={busy || !password} className="btn-primary h-10 shrink-0">
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          {busy ? "Checking" : "Check"}
        </button>
      </form>
      {error && <Callout tone="danger" title={error} />}
      {count === 0 && <Callout tone="success" title="Not found in any known leak." />}
      {count !== null && count > 0 && (
        <Callout tone="danger" title={`Seen ${count.toLocaleString()} times in leaks`}>
          Stop using this password everywhere and replace it with a unique one.
        </Callout>
      )}
    </div>
  );
}
