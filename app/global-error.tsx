"use client";

import "./globals.css";

/** Shown when the root layout itself fails (for example, the database can't be opened). */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-canvas p-6 font-sans text-slate-300 antialiased">
        <div className="w-full max-w-md text-center">
          <h1 className="text-xl font-semibold text-white">Privacy Toolkit couldn&apos;t start</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            The app hit an error while loading. This usually means the database isn&apos;t reachable. Check the app logs
            or run the launcher again.
          </p>
          {error.digest && <p className="mt-3 font-mono text-xs text-slate-600">Reference: {error.digest}</p>}
          <button type="button" onClick={reset} className="btn-primary mt-6">Try again</button>
        </div>
      </body>
    </html>
  );
}
