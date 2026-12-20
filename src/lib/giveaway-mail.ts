import { CONTACT_EMAIL } from "@/data/checkout";
import type { StoredGiveawayEntry } from "@/lib/giveaway-entries";
import { readSmtpConfig, smtpTransport } from "@/lib/smtp";

function confirmationBody(): string {
  return [
    "You are entered in the Ring Cards giveaway.",
    "",
    "Prize: one free 13 × 19″ framed Muay Thai print ($69 value).",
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
    await smtpTransport(smtp).sendMail({
      from: smtp.from,
      to: entry.email,
      subject: "You are entered: Ring Cards giveaway",
      text: confirmationBody(),
    });
  } catch (error) {
    console.error("[giveaway] confirmation mail failed", error);
  }
}
