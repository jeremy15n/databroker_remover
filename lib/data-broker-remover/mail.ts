import nodemailer from "nodemailer";
import { getSmtpConfig, SmtpConfig } from "./settings";

type Transporter = ReturnType<typeof nodemailer.createTransport>;

export async function getMailer(): Promise<{
  transporter: Transporter;
  config: SmtpConfig;
} | null> {
  const config = await getSmtpConfig();
  if (!config) return null;
  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: { user: config.user, pass: config.pass },
  });
  return { transporter, config };
}

/** Turns common SMTP errors into advice a non-technical user can act on. */
export function explainSmtpError(err: unknown): string {
  const e = err as { code?: string; responseCode?: number; message?: string };
  const msg = e?.message ?? String(err);
  if (e?.responseCode === 535 || /535|Username and Password not accepted|BadCredentials|authentication failed/i.test(msg)) {
    return "The email provider rejected the login. For Gmail, use an App Password (not your normal password) and check the Gmail address is correct.";
  }
  if (/534|Application-specific password required/i.test(msg)) {
    return "Gmail requires an App Password for this. Create one at myaccount.google.com/apppasswords (2-Step Verification must be on).";
  }
  if (e?.code === "ENOTFOUND" || e?.code === "EDNS") {
    return "The mail server name couldn't be found. Check the server address and your internet connection.";
  }
  if (e?.code === "ETIMEDOUT" || e?.code === "ECONNREFUSED" || e?.code === "ESOCKET") {
    return "Couldn't connect to the mail server. Check the server and port, or try again later.";
  }
  if (/550|5\.7\.|not allowed|sender.*(rejected|denied)/i.test(msg)) {
    return `The provider refused to send from this address: ${msg.slice(0, 200)}`;
  }
  return msg.slice(0, 300);
}
