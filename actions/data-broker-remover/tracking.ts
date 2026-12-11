"use server";

import { prisma } from "@/lib/data-broker-remover/db";
import { TrackingEntry } from "@/lib/data-broker-remover/types";

export async function getTrackingData(): Promise<TrackingEntry[]> {
  const requests = await prisma.removalRequest.findMany({
    include: { broker: true },
    orderBy: { sentAt: "desc" },
  });

  return requests.map((r) => ({
    id: r.id,
    brokerName: r.broker.name,
    sentAt: r.sentAt.toISOString(),
    status: r.status,
    responseDate: r.responseDate?.toISOString() || null,
    notes: r.notes,
  }));
}

export async function updateRequestStatus(
  requestId: number,
  status: string,
  notes?: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    await prisma.removalRequest.update({
      where: { id: requestId },
      data: {
        status,
        notes: notes || null,
        responseDate: status !== "sent" ? new Date() : undefined,
      },
    });
    return { success: true };
  } catch (error) {
    console.error("Error updating request status:", error);
    return { success: false, error: "Failed to update status." };
  }
}

export async function getWebFormBrokers() {
  return prisma.broker.findMany({
    where: { active: true, webFormUrl: { not: null } },
    orderBy: { name: "asc" },
    select: { id: true, name: true, webFormUrl: true, category: true },
  });
}

export async function getReminderStatus(): Promise<{
  showReminder: boolean;
  daysSinceLastRun: number | null;
}> {
  const user = await prisma.user.findFirst({
    where: { lastSent: { not: null } },
    orderBy: { lastSent: "desc" },
  });

  if (!user?.lastSent) {
    return { showReminder: false, daysSinceLastRun: null };
  }

  const now = Math.floor(Date.now() / 1000);
  const daysSince = Math.floor((now - user.lastSent) / 86400);

  return {
    showReminder: daysSince >= 90,
    daysSinceLastRun: daysSince,
  };
}
