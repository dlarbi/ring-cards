import nodemailer from "nodemailer";
import { CONTACT_EMAIL } from "@/data/checkout";
import type { StoredGiveawayEntry } from "@/lib/giveaway-entries";

type SmtpConfig = {
  host: string;
  port: number;
  user: string;
  pass: string;
  from: string;
};

function readSmtpConfig(): SmtpConfig | null {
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

function confirmationBody(): string {
  return [
    "You are entered in the Ring Cards giveaway.",
    "",
    "Prize: one free 13 × 19″ framed Muay Thai print ($79 value).",
    "Open to residents of the United States and Canada. We email the winner.",
    "",
    `Questions: ${CONTACT_EMAIL}`,
    "",
    "Ring Cards",
  ].join("\n");
}

/**
 * Best-effort entry confirmation. Skips when SMTP env is incomplete; never
 * throws to the caller (entry is already on disk).
 */
export async function sendGiveawayConfirmation(entry: StoredGiveawayEntry): Promise<void> {
  const smtp = readSmtpConfig();
  if (!smtp) {
    console.info("[giveaway] confirmation mail skipped (SMTP env unset or incomplete)");
    return;
  }

  try {
    const transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.port === 465,
      auth: { user: smtp.user, pass: smtp.pass },
    });

    await transporter.sendMail({
      from: smtp.from,
      to: entry.email,
      subject: "You are entered: Ring Cards giveaway",
      text: confirmationBody(),
    });
  } catch (error) {
    console.error("[giveaway] confirmation mail failed", error);
  }
}
