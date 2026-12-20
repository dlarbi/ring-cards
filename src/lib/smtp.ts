import nodemailer from "nodemailer";

export type SmtpConfig = {
  host: string;
  port: number;
  user: string;
  pass: string;
  from: string;
};

/** Same five env vars the giveaway confirmation mail already uses. */
export function readSmtpConfig(): SmtpConfig | null {
  const host = process.env.GIVEAWAY_SMTP_HOST?.trim() ?? "";
  const portRaw = process.env.GIVEAWAY_SMTP_PORT?.trim() ?? "";
  const user = process.env.GIVEAWAY_SMTP_USER?.trim() ?? "";
  const pass = process.env.GIVEAWAY_SMTP_PASS?.trim() ?? "";
  const from = process.env.GIVEAWAY_MAIL_FROM?.trim() ?? "";
  if (!host || !portRaw || !user || !pass || !from) return null;
  const port = Number(portRaw);
  if (!Number.isFinite(port) || port <= 0) return null;
  return { host, port, user, pass, from };
}

export function smtpTransport(smtp: SmtpConfig) {
  return nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.port === 465,
    auth: { user: smtp.user, pass: smtp.pass },
  });
}
