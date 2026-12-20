import { CONTACT_EMAIL } from "@/data/checkout";
import { readSmtpConfig, smtpTransport } from "@/lib/smtp";

export type ContactMail = {
  name: string;
  email: string;
  message: string;
};

export type ContactMailResult = "sent" | "unconfigured" | "failed";

function body(mail: ContactMail): string {
  return [
    "A message from the Ring Cards contact form.",
    "",
    `Name: ${mail.name}`,
    `Email: ${mail.email}`,
    "",
    mail.message,
  ].join("\n");
}

/**
 * Delivers a contact-form message to the shop inbox. Unlike giveaway
 * confirmation, this is the only copy of the message, so a missing SMTP
 * config or a send error is reported to the caller.
 */
export async function sendContactMessage(mail: ContactMail): Promise<ContactMailResult> {
  const smtp = readSmtpConfig();
  if (!smtp) {
    console.info("[contact] mail skipped (SMTP env unset or incomplete)");
    return "unconfigured";
  }

  try {
    await smtpTransport(smtp).sendMail({
      from: smtp.from,
      to: CONTACT_EMAIL,
      replyTo: mail.email,
      subject: `Ring Cards contact from ${mail.name}`,
      text: body(mail),
    });
    return "sent";
  } catch (error) {
    console.error("[contact] mail failed", error);
    return "failed";
  }
}
