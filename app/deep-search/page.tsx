import { redirect } from "next/navigation";
import { getProfile } from "@/lib/data-broker-remover/profile";
import { deepSearchAvailable } from "@/actions/data-broker-remover/deep-search";
import { DeepSearch } from "@/components/app/DeepSearch";

export const dynamic = "force-dynamic";

export default async function DeepSearchPage() {
  const profile = await getProfile();
  if (!profile) redirect("/");
  const available = await deepSearchAvailable();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-100">Deep search</h1>
        <p className="text-sm text-slate-400">
          Searches public sources for {profile.email} and any other details below, using{" "}
          <a className="link" href="https://github.com/smicallef/spiderfoot" target="_blank" rel="noreferrer">SpiderFoot</a>
          &apos;s passive modules only: no website or server is probed. Only search for yourself. A search
          takes from a few minutes to over an hour.
        </p>
      </div>
      <DeepSearch
        available={available}
        defaults={{ name: profile.fullName, phone: profile.phone ?? "", usernames: profile.usernames ?? "" }}
      />
    </div>
  );
}
