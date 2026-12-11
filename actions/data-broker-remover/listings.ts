"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/data-broker-remover/db";

const STATUSES = ["not-listed", "listed", "opt-out-sent", "removed"];

export async function setListingStatus(brokerId: number, status: string): Promise<void> {
  if (status === "unchecked") {
    await prisma.listingCheck.deleteMany({ where: { brokerId } });
  } else if (STATUSES.includes(status)) {
    await prisma.listingCheck.upsert({
      where: { brokerId },
      update: { status },
      create: { brokerId, status },
    });
  }
  revalidatePath("/people-search");
  revalidatePath("/");
}
