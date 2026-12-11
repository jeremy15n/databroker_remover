"use server";

import { revalidatePath } from "next/cache";
import { lookupBreaches, pwnedPasswordRange } from "@/lib/data-broker-remover/breaches";
import { getProfile } from "@/lib/data-broker-remover/profile";

export async function refreshBreaches() {
  const profile = await getProfile();
  if (profile) await lookupBreaches(profile.email, true);
  revalidatePath("/breaches");
  revalidatePath("/");
}

/**
 * Pwned Passwords range lookup. The browser hashes the password and sends only
 * the first 5 hex characters; the match happens in the browser too.
 */
export async function passwordRange(
  prefix: string,
): Promise<{ ok: true; body: string } | { ok: false; error: string }> {
  try {
    return { ok: true, body: await pwnedPasswordRange(prefix.toUpperCase()) };
  } catch (e) {
    console.error("Pwned Passwords lookup failed:", e);
    return { ok: false, error: "Could not reach the Pwned Passwords service. Try again later." };
  }
}
