"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="w-full max-w-md text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-red-500/30 bg-red-500/10 text-red-300">
          <AlertTriangle className="h-6 w-6" />
        </span>
        <h1 className="mt-5 text-xl font-semibold text-white">Something went wrong</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-400">
          This page hit an unexpected error. Your data is safe. Try again, and if it keeps happening check the app logs.
        </p>
        {error.digest && <p className="mt-3 font-mono text-xs text-slate-600">Reference: {error.digest}</p>}
        <div className="mt-6 flex justify-center gap-2">
          <button type="button" onClick={reset} className="btn-primary">
            <RotateCcw className="h-4 w-4" /> Try again
          </button>
          <Link href="/" className="btn-secondary">Go to overview</Link>
        </div>
      </div>
    </div>
  );
}
