import type { Metadata } from "next";
import Link from "next/link";
import { Inter } from "next/font/google";
import "./globals.css";
import { NavBar } from "@/components/app/NavBar";
import { getSmtpConfig } from "@/lib/data-broker-remover/settings";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Privacy Toolkit",
  description: "See where your personal data is exposed and get it removed. Runs on your own computer.",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const needsSetup = !(await getSmtpConfig().catch(() => null));
  return (
    <html lang="en">
      <body className={`${inter.className} min-h-screen antialiased`}>
        <header className="border-b border-slate-800">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
            <Link href="/" className="text-lg font-semibold text-slate-100">
              Privacy Toolkit
            </Link>
            <NavBar needsSetup={needsSetup} />
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
        <footer className="mx-auto max-w-6xl px-4 pb-8 text-xs text-slate-500">
          Runs on your computer. Your details are stored only in this app&apos;s local database
          and are sent only to the services each check names.
        </footer>
      </body>
    </html>
  );
}
