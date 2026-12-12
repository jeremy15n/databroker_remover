import { saveProfile } from "@/actions/data-broker-remover/profile";
import type { ProfileData } from "@/lib/data-broker-remover/profile";
import { SubmitButton } from "./forms";

function Field({
  id,
  label,
  required,
  className = "",
  ...input
}: { id: string; label: string; className?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={className}>
      <label className="label" htmlFor={id}>
        {label}
        {required && <span className="ml-0.5 text-brand-300">*</span>}
      </label>
      <input id={id} name={id} required={required} className="input" {...input} />
    </div>
  );
}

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
    <form action={saveProfile} className="space-y-6">
      <input type="hidden" name="returnTo" value={returnTo} />

      <fieldset className="space-y-4">
        <legend className="eyebrow mb-3">Identity</legend>
        <div className="grid gap-4 md:grid-cols-2">
          <Field id="fullName" label="Full name" required placeholder="Jane Doe" defaultValue={profile?.fullName ?? ""} />
          <Field id="email" label="Email" type="email" required placeholder="you@example.com" defaultValue={profile?.email ?? ""} />
          <Field id="phone" label="Phone" placeholder="+1 555 123 4567" defaultValue={profile?.phone ?? ""} />
          <Field id="usernames" label="Usernames you use online" placeholder="janedoe, jdoe88" defaultValue={profile?.usernames ?? ""} />
        </div>
      </fieldset>

      <div className="border-t border-line" />

      <fieldset className="space-y-4">
        <legend className="eyebrow mb-3">Address</legend>
        <div className="grid gap-4 md:grid-cols-2">
          <Field id="street" label="Street address" className="md:col-span-2" placeholder="123 Main St" defaultValue={profile?.street ?? ""} />
          <Field id="city" label="City" placeholder="Springfield" defaultValue={profile?.city ?? ""} />
          <Field id="state" label="State / region" placeholder="IL" defaultValue={profile?.state ?? ""} />
          <Field id="postcode" label="ZIP / postal code" placeholder="62701" defaultValue={profile?.postcode ?? ""} />
          <Field id="country" label="Country" defaultValue={profile?.country ?? "United States"} />
        </div>
      </fieldset>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
        <p className="max-w-lg text-xs leading-relaxed text-slate-500">
          The address is needed for removal requests (brokers use it to find your records); city and state make
          people-search checks accurate. Everything is stored only on this computer and can be deleted in Settings.
        </p>
        <SubmitButton pendingText="Saving">{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}
