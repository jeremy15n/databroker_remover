"use server";

import dayjs from "dayjs";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/data-broker-remover/db";
import { explainSmtpError, getMailer } from "@/lib/data-broker-remover/mail";
import { renderRemovalEmail, renderGdprRemovalEmail } from "@/lib/data-broker-remover/email-templates";
import { getProfile, hashEmail, isUS } from "@/lib/data-broker-remover/profile";

const COOLDOWN_DAYS = parseInt(process.env.COOLDOWN_DAYS || "45");
const SEND_DELAY_MS = parseInt(process.env.EMAIL_SEND_DELAY_MS || "2000");

export interface SendResult {
  success: boolean;
  error?: string;
  sent?: number;
  failed?: number;
}

/** Emails every active broker that has an address, using "My info". */
export async function sendRemovalRequests(templateType: "standard" | "gdpr"): Promise<SendResult> {
  try {
    const profile = await getProfile();
    if (!profile) return { success: false, error: "Fill in My info first." };
    if (!profile.street || !profile.city || !profile.postcode) {
      return { success: false, error: "Add your street address, city and postal code in My info: brokers need them to find your records." };
    }
    const mailer = await getMailer();
    if (!mailer) return { success: false, error: "Set up email sending on the Settings page first." };

    const userId = hashEmail(profile.email);
    const user = await prisma.user.upsert({
      where: { id: userId },
      update: {},
      create: { id: userId, verified: true },
    });

    if (user.lastSent) {
      const days = dayjs().diff(dayjs.unix(user.lastSent), "day");
      if (days < COOLDOWN_DAYS) {
        return {
          success: false,
          error: `You sent removal requests ${days} days ago. Brokers get ${COOLDOWN_DAYS} days to respond, so you can send again in ${COOLDOWN_DAYS - days} days.`,
        };
      }
    }

    const brokers = await prisma.broker.findMany({
      where: {
        active: true,
        email: { not: null },
        region: { in: isUS(profile.country) ? ["ALL", "US"] : ["ALL"] },
      },
    });
    if (brokers.length === 0) return { success: false, error: "No broker email addresses are configured." };

    const renderFn = templateType === "gdpr" ? renderGdprRemovalEmail : renderRemovalEmail;
    const details = {
      name: profile.fullName,
      street: profile.street,
      city: [profile.city, profile.state].filter(Boolean).join(", "),
      country: profile.country,
      postcode: profile.postcode,
      templateType,
    };

    // One broker failing (bad address, bounce) must not stop the rest
    let sent = 0;
    let failed = 0;
    let lastError: unknown = null;
    for (let i = 0; i < brokers.length; i++) {
      const broker = brokers[i];
      const template = renderFn({ ...details, email: profile.email, companyName: broker.name });
      try {
        await mailer.transporter.sendMail({
          from: mailer.config.from,
          to: broker.email!,
          replyTo: mailer.config.replyTo,
          cc: profile.email,
          subject: template.subject,
          html: template.html,
          text: template.text,
        });
        sent++;
        await prisma.removalRequest.create({ data: { userId, brokerId: broker.id, status: "sent" } });
      } catch (err) {
        failed++;
        lastError = err;
        console.error(`Failed to send to ${broker.name}:`, err);
        await prisma.removalRequest.create({
          data: { userId, brokerId: broker.id, status: "failed", notes: explainSmtpError(err).slice(0, 500) },
        });
        // If the first emails all fail, the email settings are wrong: stop early
        if (sent === 0 && failed >= 3) break;
      }
      if (i < brokers.length - 1) await new Promise((r) => setTimeout(r, SEND_DELAY_MS));
    }

    if (sent === 0) {
      return { success: false, error: `No emails could be sent. ${explainSmtpError(lastError)}` };
    }
    await prisma.user.update({ where: { id: userId }, data: { lastSent: dayjs().unix() } });
    revalidatePath("/removal");
    revalidatePath("/");
    return { success: true, sent, failed };
  } catch (error) {
    console.error("Error sending emails:", error);
    return { success: false, error: "Failed to send emails. Check your email settings and the app logs." };
  }
}
