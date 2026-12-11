import { saveProfile } from "@/actions/data-broker-remover/profile";
import type { ProfileData } from "@/lib/data-broker-remover/profile";

/** "My info" form. Plain server form: works without JavaScript. */
export function ProfileForm({
  profile,
  returnTo,
  submitLabel = "Save",
}: {
  profile?: ProfileData | null;
  returnTo: string;
  submitLabel?: string;
}) {
  return (
    <form action={saveProfile} className="space-y-4">
      <input type="hidden" name="returnTo" value={returnTo} />
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="label" htmlFor="fullName">Full name *</label>
          <input id="fullName" name="fullName" required className="input" placeholder="Jane Doe" defaultValue={profile?.fullName ?? ""} />
        </div>
        <div>
          <label className="label" htmlFor="email">Email *</label>
          <input id="email" name="email" type="email" required className="input" placeholder="you@example.com" defaultValue={profile?.email ?? ""} />
        </div>
        <div>
          <label className="label" htmlFor="phone">Phone</label>
          <input id="phone" name="phone" className="input" placeholder="+1 555 123 4567" defaultValue={profile?.phone ?? ""} />
        </div>
        <div>
          <label className="label" htmlFor="usernames">Usernames you use online</label>
          <input id="usernames" name="usernames" className="input" placeholder="janedoe, jdoe88" defaultValue={profile?.usernames ?? ""} />
        </div>
        <div className="md:col-span-2">
          <label className="label" htmlFor="street">Street address</label>
          <input id="street" name="street" className="input" placeholder="123 Main St" defaultValue={profile?.street ?? ""} />
        </div>
        <div>
          <label className="label" htmlFor="city">City</label>
          <input id="city" name="city" className="input" placeholder="Springfield" defaultValue={profile?.city ?? ""} />
        </div>
        <div>
          <label className="label" htmlFor="state">State / region</label>
          <input id="state" name="state" className="input" placeholder="IL" defaultValue={profile?.state ?? ""} />
        </div>
        <div>
          <label className="label" htmlFor="postcode">ZIP / postal code</label>
          <input id="postcode" name="postcode" className="input" placeholder="62701" defaultValue={profile?.postcode ?? ""} />
        </div>
        <div>
          <label className="label" htmlFor="country">Country</label>
          <input id="country" name="country" className="input" defaultValue={profile?.country ?? "United States"} />
        </div>
      </div>
      <p className="text-xs text-slate-500">
        Only name and email are required. The address is needed for removal requests (brokers use
        it to find your records); city and state make people-search checks accurate. Everything is
        stored only on this computer and you can delete it on the Settings page.
      </p>
      <button type="submit" className="btn-primary">{submitLabel}</button>
    </form>
  );
}
