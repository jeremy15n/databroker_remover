import crypto from "crypto";
import { prisma } from "./db";

export async function getProfile() {
  return prisma.profile.findUnique({ where: { id: 1 } });
}

export type ProfileData = NonNullable<Awaited<ReturnType<typeof getProfile>>>;

/** Removal history is keyed by a hash of the email, never the address itself.
 *  Case and surrounding spaces are ignored so the key doesn't change if the address is retyped. */
export function hashEmail(email: string): string {
  return crypto.createHash("sha256").update(email.trim().toLowerCase()).digest("hex");
}

export function isUS(country: string | null | undefined): boolean {
  return /^(us|usa|u\.s\.a?\.?|united states( of america)?|america)$/i.test((country ?? "").trim());
}

export function splitName(fullName: string): { first: string; last: string } {
  const parts = fullName.trim().split(/\s+/);
  return { first: parts[0] ?? "", last: parts.length > 1 ? parts[parts.length - 1] : "" };
}
