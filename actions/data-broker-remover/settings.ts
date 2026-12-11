"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getSettings, saveSettings } from "@/lib/data-broker-remover/settings";
import { explainSmtpError, getMailer } from "@/lib/data-broker-remover/mail";
import { getProfile } from "@/lib/data-broker-remover/profile";

const PRESETS: Record<string, { host: string; port: string; secure: string }> = {
  gmail: { host: "smtp.gmail.com", port: "465", secure: "true" },
  outlook: { host: "smtp-mail.outlook.com", port: "587", secure: "false" },
};

type Result = { ok: boolean; message: string };

export async function saveEmailSettings(formData: FormData): Promise<Result> {
  const fail = (message: string): Result => ({ ok: false, message });
  const provider = String(formData.get("provider") || "gmail");
  const user = String(formData.get("user") ?? "").trim();
  // Google shows App Passwords as "abcd efgh ijkl mnop": spaces aren't part of it
  let pass = String(formData.get("pass") ?? "");
  pass = provider === "gmail" ? pass.replace(/\s+/g, "") : pass.trim();
  const current = await getSettings();
  if (!pass && current.smtp_pass && current.smtp_user === user) pass = current.smtp_pass; // keep saved password

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user) && provider !== "other") return fail("Enter the email address you'll send from.");
  if (!pass) return fail("Enter the password.");
  if (provider === "gmail" && pass.length !== 16) {
    return fail("A Gmail App Password is 16 letters (Google shows it in four groups of four). Your normal Gmail password won't work.");
  }

  let host: string, port: string, secure: string;
  if (provider === "other") {
    host = String(formData.get("host") ?? "").trim();
    port = String(formData.get("port") ?? "587").trim() || "587";
    secure = port === "465" ? "true" : "false";
    if (!host) return fail("Enter the SMTP server address.");
  } else {
    ({ host, port, secure } = PRESETS[provider] ?? PRESETS.gmail);
  }
  const from = String(formData.get("from") ?? "").trim() || user;
  const replyTo = String(formData.get("replyTo") ?? "").trim();

  await saveSettings({
    smtp_provider: provider,
    smtp_host: host,
    smtp_port: port,
    smtp_secure: secure,
    smtp_user: user,
    smtp_pass: pass,
    smtp_from: from,
    reply_to: replyTo,
  });
  revalidatePath("/", "layout");
  return { ok: true, message: "Saved. Send a test email to make sure it works." };
}

export async function sendTestEmail(): Promise<{ ok: boolean; message: string }> {
  const mailer = await getMailer();
  if (!mailer) return { ok: false, message: "Save your email settings first." };
  const profile = await getProfile();
  const to = profile?.email || mailer.config.from;
  try {
    await mailer.transporter.sendMail({
      from: mailer.config.from,
      to,
      subject: "Test from your Privacy Toolkit",
      text: "Email sending works. Your removal requests will be sent from this account.",
    });
    return { ok: true, message: `Test email sent to ${to}. Check your inbox (and spam folder).` };
  } catch (e) {
    console.error("Test email failed:", e);
    return { ok: false, message: explainSmtpError(e) };
  }
}

export async function saveHibpKey(formData: FormData) {
  const key = String(formData.get("hibpKey") ?? "").trim();
  await saveSettings({ hibp_api_key: key });
  revalidatePath("/", "layout");
  redirect("/settings?saved=hibp#breaches");
}
