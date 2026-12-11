import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/data-broker-remover/db";
import { getProfile, hashEmail, isUS } from "@/lib/data-broker-remover/profile";
import { getSmtpConfig } from "@/lib/data-broker-remover/settings";
import { daysSinceUnix } from "@/lib/data-broker-remover/time";
import { getBrokerNames } from "@/lib/data-broker-remover/broker-list";
import { getTrackingData } from "@/actions/data-broker-remover/tracking";
import { RemovalSender } from "@/components/app/RemovalSender";
import { TrackingDashboard } from "@/components/data-broker-remover/TrackingDashboard";
import { DataBrokerInfo } from "@/components/data-broker-remover/DataBrokerInfo";

export const dynamic = "force-dynamic";

const COOLDOWN_DAYS = parseInt(process.env.COOLDOWN_DAYS || "45");

export default async function RemovalPage() {
  const profile = await getProfile();
  if (!profile) redirect("/");

  const [smtp, brokerCount, requests, webFormBrokers, brokerNames, user] = await Promise.all([
    getSmtpConfig(),
    prisma.broker.count({
      where: { active: true, email: { not: null }, region: { in: isUS(profile.country) ? ["ALL", "US"] : ["ALL"] } },
    }),
    getTrackingData(),
    prisma.broker.findMany({
      where: { active: true, webFormUrl: { not: null }, category: { not: "people-search" } },
      orderBy: { name: "asc" },
      select: { id: true, name: true, webFormUrl: true, category: true },
    }),
    getBrokerNames(),
    prisma.user.findUnique({ where: { id: hashEmail(profile.email) } }),
  ]);

  const daysSince = user?.lastSent ? daysSinceUnix(user.lastSent) : null;
  let disabledReason: string | undefined;
  if (!smtp) disabledReason = "Set up email sending on the Settings page first.";
  else if (!profile.street || !profile.city || !profile.postcode)
    disabledReason = "Add your street address, city and ZIP in My info: brokers need them to find your records.";
  else if (daysSince !== null && daysSince < COOLDOWN_DAYS)
    disabledReason = `Sent ${daysSince} days ago. Brokers have ${COOLDOWN_DAYS} days to respond; you can send again in ${COOLDOWN_DAYS - daysSince} days.`;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-slate-100">Removal requests</h1>
        <p className="text-sm text-slate-400">
          Emails data brokers asking them to delete everything they hold about you. Sent from your own
          email account, with you CC&apos;d on each one.
        </p>
      </div>

      <section className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <div className="card space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-slate-100">Sent on your behalf</h2>
            <Link href="/settings#me" className="link text-xs">Edit</Link>
          </div>
          <p className="text-slate-300">{profile.fullName}</p>
          <p className="text-slate-400">{profile.email}</p>
          <p className="text-slate-400">
            {[profile.street, [profile.city, profile.state].filter(Boolean).join(", "), profile.postcode, profile.country]
              .filter(Boolean)
              .join(" · ") || "No address yet"}
          </p>
          <p className="pt-2 text-xs text-slate-500">
            From: {smtp ? smtp.from : <Link href="/settings#email" className="link">set up email</Link>}
          </p>
        </div>
        <div className="card">
          <RemovalSender brokerCount={brokerCount} disabledReason={disabledReason} />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-100">Tracking</h2>
        <p className="text-sm text-slate-400">
          Update each broker&apos;s status as replies arrive. People-search sites are handled on the{" "}
          <Link href="/people-search" className="link">People search</Link> page.
        </p>
        <TrackingDashboard requests={requests} webFormBrokers={webFormBrokers} />
      </section>

      <section>
        <DataBrokerInfo brokerNames={brokerNames} />
      </section>
    </div>
  );
}
