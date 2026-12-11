"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/data-broker-remover/db";
import { PROFILES, ProfileId } from "@/lib/scanner/profiles";
import { checkOwnership, newVerifyToken, parseTarget, portOf } from "@/lib/scanner/targets";

const REQUIRE_VERIFICATION = process.env.REQUIRE_VERIFICATION !== "false";

function back(path: string, error: string): never {
  redirect(`${path}?error=${encodeURIComponent(error)}`);
}

export async function addTarget(formData: FormData) {
  const parsed = parseTarget(String(formData.get("target") ?? ""));
  if ("error" in parsed) back("/scanner", parsed.error);
  const label = String(formData.get("label") ?? "").trim().slice(0, 100) || null;

  const existing = await prisma.target.findUnique({ where: { value: parsed.value } });
  if (existing) redirect(`/scanner/targets/${existing.id}`);

  const target = await prisma.target.create({
    data: { ...parsed, label, verifyToken: newVerifyToken() },
  });
  redirect(`/scanner/targets/${target.id}`);
}

export async function verifyTarget(formData: FormData) {
  const id = Number(formData.get("id"));
  const target = await prisma.target.findUnique({ where: { id } });
  if (!target) redirect("/scanner");
  const path = `/scanner/targets/${id}`;

  const attest = formData.get("attest") === "on";
  const attestAllowed = target.isPrivate || !REQUIRE_VERIFICATION;

  if (attestAllowed && formData.get("mode") === "attest") {
    if (!attest) back(path, "Tick the box to confirm you own or are authorized to test this system.");
    await prisma.target.update({
      where: { id },
      data: { verifiedAt: new Date(), verifyMethod: target.isPrivate ? "private-attestation" : "attestation" },
    });
    revalidatePath(path);
    redirect(path);
  }

  const result = await checkOwnership(target.host, target.verifyToken, portOf(target.value, target.kind));
  if (!result.ok) back(path, `Verification failed. ${result.detail}`);
  await prisma.target.update({
    where: { id },
    data: { verifiedAt: new Date(), verifyMethod: result.method },
  });
  revalidatePath(path);
  redirect(path);
}

export async function startScan(formData: FormData) {
  const targetId = Number(formData.get("targetId"));
  const path = `/scanner/targets/${targetId}`;
  const target = await prisma.target.findUnique({ where: { id: targetId } });
  if (!target) redirect("/scanner");
  if (!target.verifiedAt) back(path, "Verify the target before scanning it.");

  const profileId = String(formData.get("profile")) as ProfileId;
  const profile = PROFILES[profileId];
  if (!profile) back(path, "Choose a scan profile.");
  if (formData.get("authorized") !== "on") {
    back(path, "Confirm that you own or are authorized to test this system.");
  }
  if (profile.intrusive && formData.get("intrusive") !== "on") {
    back(path, "Confirm that you understand the active scan sends attack traffic.");
  }

  const busy = await prisma.scan.findFirst({
    where: { targetId, status: { in: ["queued", "running", "cancelling"] } },
  });
  if (busy) redirect(`/scanner/scans/${busy.id}`);

  const scan = await prisma.scan.create({ data: { targetId, profile: profile.id } });
  redirect(`/scanner/scans/${scan.id}`);
}

export async function cancelScan(formData: FormData) {
  const id = Number(formData.get("id"));
  const scan = await prisma.scan.findUnique({ where: { id } });
  if (!scan) redirect("/scanner");
  if (scan.status === "queued") {
    await prisma.scan.update({ where: { id }, data: { status: "cancelled", finishedAt: new Date() } });
  } else if (scan.status === "running") {
    await prisma.scan.update({ where: { id }, data: { status: "cancelling", phase: "Stopping" } });
  }
  revalidatePath(`/scanner/scans/${id}`);
  redirect(`/scanner/scans/${id}`);
}

export async function deleteScan(formData: FormData) {
  const id = Number(formData.get("id"));
  const scan = await prisma.scan.findUnique({ where: { id } });
  if (!scan) redirect("/scanner");
  if (["queued", "running", "cancelling"].includes(scan.status)) {
    back(`/scanner/scans/${id}`, "Stop the scan before deleting it.");
  }
  await prisma.scan.delete({ where: { id } });
  redirect(`/scanner/targets/${scan.targetId}`);
}

export async function deleteTarget(formData: FormData) {
  const id = Number(formData.get("id"));
  const running = await prisma.scan.findFirst({
    where: { targetId: id, status: { in: ["queued", "running", "cancelling"] } },
  });
  if (running) back(`/scanner/targets/${id}`, "Stop the running scan before deleting this target.");
  await prisma.target.delete({ where: { id } }).catch(() => {});
  redirect("/scanner");
}
