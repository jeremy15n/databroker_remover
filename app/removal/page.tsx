import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarClock, CheckCircle2, Mail, MailCheck, Send, UserRound } from "lucide-react";
import { prisma } from "@/lib/data-broker-remover/db";
import { getProfile, hashEmail, isUS } from "@/lib/data-broker-remover/profile";
import { getSmtpConfig } from "@/lib/data-broker-remover/settings";
import { daysSinceUnix } from "@/lib/data-broker-remover/time";
import { getBrokerNames } from "@/lib/data-broker-remover/broker-list";
import { getTrackingData } from "@/actions/data-broker-remover/tracking";
import { RemovalSender } from "@/components/app/RemovalSender";
import { TrackingDashboard } from "@/components/data-broker-remover/TrackingDashboard";
import { DataBrokerInfo } from "@/components/data-broker-remover/DataBrokerInfo";
import { KeyValue, Meter, PageHeader, Panel, Pill, SectionHeading, StatCard } from "@/components/app/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Removal requests" };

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

  const completed = requests.filter((r) => r.status === "completed").length;
  const responded = requests.filter((r) => r.status === "acknowledged" || r.status === "completed").length;
  const address = [profile.street, [profile.city, profile.state].filter(Boolean).join(", "), profile.postcode, profile.country]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Remediate"
        title="Removal requests"
        description="Email data brokers asking them to delete everything they hold about you. Sent from your own email account, with you CC'd on each one."
      />

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Brokers covered" icon={Mail} tone="brand" value={brokerCount} sub="Accept email requests" />
        <StatCard label="Requests sent" icon={Send} value={requests.length} sub={daysSince === null ? "Not sent yet" : `Last batch ${daysSince}d ago`} />
        <StatCard label="Responded" icon={MailCheck} tone="info" value={responded} sub="Acknowledged or completed" />
        <StatCard label="Completed" icon={CheckCircle2} tone={completed ? "good" : "neutral"} value={completed} sub="Data confirmed deleted" />
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.5fr_1fr] lg:items-start">
        <Panel title="New batch" icon={Send} description="Choose a template and send to every broker at once.">
          <RemovalSender brokerCount={brokerCount} disabledReason={disabledReason} />
        </Panel>

        <div className="space-y-4">
          <Panel
            title="Sent on your behalf"
            icon={UserRound}
            actions={<Link href="/settings#me" className="btn-ghost btn-sm">Edit</Link>}
          >
            <dl className="divide-line -my-2">
              <KeyValue label="Name">{profile.fullName}</KeyValue>
              <KeyValue label="Email">{profile.email}</KeyValue>
              <KeyValue label="Address">{address || <span className="text-amber-300">Missing</span>}</KeyValue>
              <KeyValue label="From">
                {smtp ? smtp.from : <Link href="/settings#email" className="link">Set up email</Link>}
              </KeyValue>
            </dl>
          </Panel>

          <Panel title="Response window" icon={CalendarClock}>
            {daysSince === null ? (
              <p className="text-sm text-slate-400">The {COOLDOWN_DAYS}-day response window starts when you send your first batch.</p>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-400">Day {Math.min(daysSince, COOLDOWN_DAYS)} of {COOLDOWN_DAYS}</span>
                  {daysSince >= COOLDOWN_DAYS ? <Pill tone="good" dot>Ready to resend</Pill> : <Pill tone="info" dot>Waiting</Pill>}
                </div>
                <Meter value={Math.min(daysSince, COOLDOWN_DAYS)} max={COOLDOWN_DAYS} tone={daysSince >= COOLDOWN_DAYS ? "good" : "info"} label="Response window elapsed" />
              </div>
            )}
          </Panel>
        </div>
      </section>

      <section className="space-y-4">
        <SectionHeading
          title="Tracking"
          description={
            <>
              People-search sites are handled on the <Link href="/people-search" className="link">People search</Link> page.
            </>
          }
        />
        <TrackingDashboard requests={requests} webFormBrokers={webFormBrokers} />
      </section>

      <section className="space-y-4">
        <SectionHeading title="FAQ" />
        <DataBrokerInfo brokerNames={brokerNames} />
      </section>
    </div>
  );
}
