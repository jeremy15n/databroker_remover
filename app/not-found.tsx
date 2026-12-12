import Link from "next/link";
import { Compass } from "lucide-react";

export const metadata = { title: "Not found" };

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="w-full max-w-md text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-surface-raised text-slate-400">
          <Compass className="h-6 w-6" />
        </span>
        <p className="mt-5 font-mono text-xs text-brand-300">404</p>
        <h1 className="mt-1 text-xl font-semibold text-white">Page not found</h1>
        <p className="mt-2 text-sm text-slate-400">It may have been deleted, or the link is wrong.</p>
        <div className="mt-6 flex justify-center">
          <Link href="/" className="btn-primary">Go to overview</Link>
        </div>
      </div>
    </div>
  );
}
