import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/app/AppShell";
import { getSmtpConfig } from "@/lib/data-broker-remover/settings";
import { getProfile } from "@/lib/data-broker-remover/profile";

const sans = Inter({ subsets: ["latin"], variable: "--font-sans" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: { default: "Privacy Toolkit", template: "%s · Privacy Toolkit" },
  description: "See where your personal data is exposed and get it removed. Runs on your own computer.",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [smtp, profile] = await Promise.all([getSmtpConfig().catch(() => null), getProfile().catch(() => null)]);
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body className="min-h-screen font-sans antialiased">
        <AppShell needsSetup={!smtp} user={profile ? { name: profile.fullName, email: profile.email } : null}>
          {children}
        </AppShell>
      </body>
    </html>
  );
}
