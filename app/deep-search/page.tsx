import { redirect } from "next/navigation";
import { getProfile } from "@/lib/data-broker-remover/profile";
import { deepSearchAvailable } from "@/actions/data-broker-remover/deep-search";
import { DeepSearch } from "@/components/app/DeepSearch";
import { PageHeader, Pill } from "@/components/app/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Deep search" };

export default async function DeepSearchPage() {
  const profile = await getProfile();
  if (!profile) redirect("/");
  const available = await deepSearchAvailable();

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Monitor"
        title="Deep search"
        description={
          <>
            Searches public sources for <span className="text-slate-200">{profile.email}</span> and any other details below, using{" "}
            <a className="link" href="https://github.com/smicallef/spiderfoot" target="_blank" rel="noreferrer">SpiderFoot</a>
            &apos;s passive modules only: no website or server is probed. Only search for yourself. A search takes from a few
            minutes to over an hour.
          </>
        }
        actions={
          available ? <Pill tone="good" dot>Engine online</Pill> : <Pill tone="warning" dot pulse>Engine starting</Pill>
        }
      />
      <DeepSearch
        available={available}
        defaults={{ name: profile.fullName, phone: profile.phone ?? "", usernames: profile.usernames ?? "" }}
      />
    </div>
  );
}
