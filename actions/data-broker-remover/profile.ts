"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma, prismaBase, withBusyRetry } from "@/lib/data-broker-remover/db";
import { deleteScan as sfDeleteScan, stopScan as sfStopScan } from "@/lib/data-broker-remover/spiderfoot";

function field(formData: FormData, name: string, max = 200): string | null {
  const v = String(formData.get(name) ?? "").trim().slice(0, max);
  return v || null;
}

export async function saveProfile(formData: FormData) {
  const returnTo = String(formData.get("returnTo") || "/");
  const fullName = field(formData, "fullName");
  const email = field(formData, "email")?.toLowerCase() ?? null;
  if (!fullName || !/\S+\s+\S+/.test(fullName)) {
    redirect(`${returnTo}?error=${encodeURIComponent("Enter your first and last name.")}`);
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    redirect(`${returnTo}?error=${encodeURIComponent("Enter a valid email address.")}`);
  }
  const data = {
    fullName,
    email,
    phone: field(formData, "phone", 40),
    street: field(formData, "street"),
    city: field(formData, "city", 100),
    state: field(formData, "state", 60),
    postcode: field(formData, "postcode", 20),
    country: field(formData, "country", 60) ?? "United States",
    usernames: field(formData, "usernames", 300),
  };
  await prisma.profile.upsert({ where: { id: 1 }, update: data, create: { id: 1, ...data } });
  revalidatePath("/", "layout");
  redirect(`${returnTo}?saved=1`);
}

/** Removes everything this app stored about you, including settings and deep-search results. */
export async function deleteAllData() {
  const scans = await prisma.exposureScan.findMany();
  for (const s of scans) {
    await sfStopScan(s.sfScanId);
    await sfDeleteScan(s.sfScanId);
  }
  // All or nothing; retried as a whole if the scan worker has the database busy
  await withBusyRetry(() =>
    prismaBase.$transaction([
      prismaBase.exposureScan.deleteMany(),
      prismaBase.removalRequest.deleteMany(),
      prismaBase.user.deleteMany(),
      prismaBase.listingCheck.deleteMany(),
      prismaBase.breachCheck.deleteMany(),
      prismaBase.profile.deleteMany(),
      prismaBase.setting.deleteMany(),
    ]),
  );
  revalidatePath("/", "layout");
  redirect("/?deleted=1");
}
