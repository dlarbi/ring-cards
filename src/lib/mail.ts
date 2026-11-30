/** Thin Resend HTTP client — no SDK dependency. */

export function hasResendKey(): boolean {
  const key = process.env.RESEND_API_KEY;
  return Boolean(key && key.startsWith("re_") && key.length > 20);
}

export type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

export type SendEmailResult = { ok: true; id: string } | { ok: false; message: string };

/**
 * Sends one email via Resend. From-address defaults to orders@muaythairingcards.com
 * once that domain is verified in Resend; override with ORDER_EMAIL_FROM.
 */
export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!hasResendKey() || !apiKey) {
    return { ok: false, message: "RESEND_API_KEY is not set." };
  }

  const from =
    process.env.ORDER_EMAIL_FROM?.trim() || "Ring Cards <orders@muaythairingcards.com>";

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [input.to],
      subject: input.subject,
      html: input.html,
      text: input.text,
    }),
  });

  const body = (await response.json().catch(() => ({}))) as { id?: string; message?: string };
  if (!response.ok) {
    return { ok: false, message: body.message || `Resend HTTP ${response.status}` };
  }
  return { ok: true, id: body.id || "sent" };
}
