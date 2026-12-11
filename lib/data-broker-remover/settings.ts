import { prisma } from "./db";

// Settings are entered on the Settings page and stored in this computer's
// database. Environment variables (.env) still work as a fallback.

export type SettingKey =
  | "smtp_provider"
  | "smtp_host"
  | "smtp_port"
  | "smtp_secure"
  | "smtp_user"
  | "smtp_pass"
  | "smtp_from"
  | "reply_to"
  | "hibp_api_key";

const ENV_FALLBACK: Record<SettingKey, string> = {
  smtp_provider: "",
  smtp_host: "SMTP_HOST",
  smtp_port: "SMTP_PORT",
  smtp_secure: "SMTP_SECURE",
  smtp_user: "SMTP_USER",
  smtp_pass: "SMTP_PASS",
  smtp_from: "SMTP_FROM",
  reply_to: "REPLY_TO",
  hibp_api_key: "HIBP_API_KEY",
};

export async function getSettings(): Promise<Record<SettingKey, string>> {
  const rows = await prisma.setting.findMany();
  const db = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  const out = {} as Record<SettingKey, string>;
  for (const key of Object.keys(ENV_FALLBACK) as SettingKey[]) {
    const env = ENV_FALLBACK[key] ? process.env[ENV_FALLBACK[key]] : undefined;
    out[key] = (db[key] ?? env ?? "").trim();
  }
  return out;
}

export async function saveSettings(values: Partial<Record<SettingKey, string>>): Promise<void> {
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined) continue;
    await prisma.setting.upsert({
      where: { key },
      update: { value },
      create: { key, value },
    });
  }
}

export interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
  replyTo: string;
}

export async function getSmtpConfig(): Promise<SmtpConfig | null> {
  const s = await getSettings();
  // Ignore the placeholder values from old .env.example files
  const placeholder = /re_your_api_key_here|your_16_char_app_password|you@gmail\.com/i;
  if (!s.smtp_host || !s.smtp_user || !s.smtp_pass || placeholder.test(s.smtp_pass + s.smtp_user)) {
    return null;
  }
  const port = parseInt(s.smtp_port || "465", 10);
  return {
    host: s.smtp_host,
    port,
    secure: s.smtp_secure ? s.smtp_secure !== "false" : port === 465,
    user: s.smtp_user,
    pass: s.smtp_pass,
    from: s.smtp_from || s.smtp_user,
    replyTo: s.reply_to || s.smtp_from || s.smtp_user,
  };
}
