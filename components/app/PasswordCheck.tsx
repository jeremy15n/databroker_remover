"use client";

import { useState } from "react";
import { passwordRange } from "@/actions/data-broker-remover/breaches";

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
      <form onSubmit={check} className="flex gap-3">
        <input
          type="password"
          autoComplete="off"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Type a password to check"
          className="input"
        />
        <button type="submit" disabled={busy || !password} className="btn-primary shrink-0">
          {busy ? "Checking..." : "Check"}
        </button>
      </form>
      {error && <p className="text-sm text-red-400">{error}</p>}
      {count === 0 && <p className="text-sm text-emerald-400">Not found in any known leak.</p>}
      {count !== null && count > 0 && (
        <p className="text-sm text-red-400">
          This password has appeared {count.toLocaleString()} times in leaks. Stop using it everywhere.
        </p>
      )}
    </div>
  );
}
