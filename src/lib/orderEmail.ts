import { countryLabel, shippingMethodFor, type Order } from "@/data/checkout";
import { formatPrice } from "@/data/posters";
import { sendEmail, type SendEmailResult } from "@/lib/mail";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Plain + HTML confirmation for a paid Ring Cards order. */
export function buildOrderConfirmationEmail(order: Order): { subject: string; html: string; text: string } {
  const method = shippingMethodFor(order.shippingMethod);
  const shipTo = [
    order.address.name,
    order.address.line1,
    order.address.line2,
    `${order.address.city}, ${order.address.region} ${order.address.postalCode}`,
    countryLabel(order.address.country),
  ]
    .filter(Boolean)
    .join("\n");

  const lineText = order.lines
    .map(
      line =>
        `• ${line.title} — ${line.sizeLabel}, ${line.finishLabel}, ${line.frameLabel} ×${line.quantity} — ${formatPrice(line.unitPrice * line.quantity)}`,
    )
    .join("\n");

  const subject = `Ring Cards order ${order.id} confirmed`;

  const text = [
    `Thanks for your order, ${order.address.name.split(/\s+/)[0] || "there"}.`,
    "",
    `Order ${order.id}`,
    `Paid with ${order.payment.wallet}${order.payment.last4 ? ` · ${order.payment.brand} ···· ${order.payment.last4}` : ""}`,
    "",
    "Prints",
    lineText,
    "",
    `Subtotal ${formatPrice(order.subtotal)}`,
    `Shipping (${method.label}) ${formatPrice(order.shipping)}`,
    order.handling > 0 ? `Framed handling ${formatPrice(order.handling)}` : null,
    `Total ${formatPrice(order.total)}`,
    "",
    "Ship to",
    shipTo,
    "",
    `Confirmation also goes to ${order.address.email}.`,
    "— Ring Cards",
    "https://muaythairingcards.com",
  ]
    .filter(line => line !== null)
    .join("\n");

  const rows = order.lines
    .map(line => {
      const detail = `${escapeHtml(line.sizeLabel)} · ${escapeHtml(line.finishLabel)} · ${escapeHtml(line.frameLabel)} ×${line.quantity}`;
      return `<tr>
        <td style="padding:10px 0;border-bottom:1px solid #111;vertical-align:top;">
          <div style="font-weight:700;">${escapeHtml(line.title)}</div>
          <div style="color:#444;font-size:13px;margin-top:4px;">${detail}</div>
        </td>
        <td style="padding:10px 0;border-bottom:1px solid #111;text-align:right;white-space:nowrap;vertical-align:top;font-weight:700;">
          ${escapeHtml(formatPrice(line.unitPrice * line.quantity))}
        </td>
      </tr>`;
    })
    .join("");

  const html = `<!doctype html>
<html>
<body style="margin:0;padding:0;background:#ffd400;font-family:Arial,Helvetica,sans-serif;color:#111;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#ffd400;padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" style="max-width:560px;background:#fff;border:3px solid #111;box-shadow:6px 6px 0 #111;">
        <tr><td style="padding:20px 24px;background:#e30613;color:#fff;border-bottom:3px solid #111;">
          <div style="font-size:12px;letter-spacing:0.14em;text-transform:uppercase;font-weight:700;">Ring Cards</div>
          <div style="font-size:28px;font-weight:900;margin-top:6px;line-height:1.1;">Order confirmed</div>
        </td></tr>
        <tr><td style="padding:24px;">
          <p style="margin:0 0 16px;font-size:16px;">Thanks — we got payment for <strong>${escapeHtml(order.id)}</strong>.</p>
          <p style="margin:0 0 20px;font-size:14px;color:#333;">Paid with ${escapeHtml(order.payment.wallet)}${
            order.payment.last4
              ? ` · ${escapeHtml(order.payment.brand)} ···· ${escapeHtml(order.payment.last4)}`
              : ""
          }</p>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:14px;">${rows}</table>
          <table role="presentation" width="100%" style="margin-top:16px;font-size:14px;">
            <tr><td>Subtotal</td><td align="right">${escapeHtml(formatPrice(order.subtotal))}</td></tr>
            <tr><td>Shipping (${escapeHtml(method.label)})</td><td align="right">${escapeHtml(formatPrice(order.shipping))}</td></tr>
            ${
              order.handling > 0
                ? `<tr><td>Framed handling</td><td align="right">${escapeHtml(formatPrice(order.handling))}</td></tr>`
                : ""
            }
            <tr><td style="padding-top:10px;font-size:18px;font-weight:900;">Total</td><td align="right" style="padding-top:10px;font-size:18px;font-weight:900;">${escapeHtml(formatPrice(order.total))}</td></tr>
          </table>
          <div style="margin-top:24px;padding-top:16px;border-top:2px solid #111;">
            <div style="font-size:12px;letter-spacing:0.12em;text-transform:uppercase;font-weight:700;margin-bottom:8px;">Ship to</div>
            <div style="font-size:14px;white-space:pre-line;line-height:1.45;">${escapeHtml(shipTo)}</div>
            <div style="font-size:13px;color:#444;margin-top:12px;">Confirmation sent to ${escapeHtml(order.address.email)}</div>
          </div>
        </td></tr>
        <tr><td style="padding:14px 24px;background:#111;color:#ffd400;font-size:12px;font-weight:700;">
          muaythairingcards.com · fight-card prints
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  return { subject, html, text };
}

/** Sends the branded confirmation; caller handles Stripe idempotency metadata. */
export async function sendOrderConfirmation(order: Order): Promise<SendEmailResult> {
  const email = order.address.email.trim();
  if (!email) return { ok: false, message: "Order has no email." };
  const content = buildOrderConfirmationEmail(order);
  return sendEmail({ to: email, ...content });
}
