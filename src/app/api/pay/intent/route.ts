import {
  CURRENCY,
  toMinorUnits,
  validateCheckout,
  type CheckoutPayload,
  type CreateIntentResponse,
} from "@/data/checkout";
import { verifyOfferClaim } from "@/data/offers-server";
import { getStripe, hasStripeSecret } from "@/lib/stripe";

const fail = (message: string, status = 400) =>
  Response.json({ status: "failed", message } satisfies CreateIntentResponse, { status });

/** A short, metadata-safe summary of the bag for the Stripe dashboard. */
function summariseLines(lines: CheckoutPayload["lines"]): string {
  return lines
    .map(line => `${line.posterId} ${line.sizeId}/${line.finishId}/${line.frameId} ×${line.quantity}`)
    .join("; ")
    .slice(0, 480);
}

/**
 * Creates the Stripe PaymentIntent for a checkout. The amount is always priced
 * from the catalog on the server, never taken from the client, so the shopper
 * can't choose their own price. The returned client secret lets the Express
 * Checkout Element (Apple Pay / Google Pay) complete the charge in the browser.
 */
export async function POST(request: Request) {
  if (!hasStripeSecret()) return fail("Payments aren't configured yet.", 503);

  let body: Partial<CheckoutPayload>;
  try {
    body = await request.json();
  } catch {
    return fail("Send the order as JSON.");
  }

  let offer = body.offer ?? null;
  if (offer) {
    const lines = Array.isArray(body.lines) ? body.lines : [];
    const country = body.address?.country === "CA" ? "CA" : "US";
    const verified = verifyOfferClaim(offer, lines as CheckoutPayload["lines"], country);
    if (!verified.ok) return fail(verified.message);
    offer = verified.claim;
  }

  const checkout = validateCheckout({ ...body, offer });
  if (!checkout.ok) return fail(checkout.message);

  const { totals, address, shippingMethod, lines } = checkout;
  const amount = toMinorUnits(totals.total);

  try {
    const stripe = getStripe();
    const intent = await stripe.paymentIntents.create({
      amount,
      currency: CURRENCY,
      // Card (+ Apple Pay / Google Pay). No ACH / bank account on checkout.
      allowed_payment_method_types: ["card"],
      receipt_email: address.email,
      description: `Ring Cards · ${totals.itemCount} print${totals.itemCount === 1 ? "" : "s"}`,
      metadata: {
        shippingMethod,
        itemCount: String(totals.itemCount),
        // Server-priced shipping (cents) — never trust a client-provided shipping total.
        shippingCents: String(toMinorUnits(totals.shipping)),
        discountCents: String(toMinorUnits(totals.discount)),
        offerCampaign: totals.offerCampaignId ?? "",
        lines: summariseLines(lines),
      },
      shipping: {
        name: address.name,
        address: {
          line1: address.line1,
          line2: address.line2 || undefined,
          city: address.city,
          state: address.region,
          postal_code: address.postalCode,
          country: address.country,
        },
      },
    });

    if (!intent.client_secret) return fail("Stripe didn't return a client secret.", 502);

    return Response.json({
      status: "ready",
      clientSecret: intent.client_secret,
      paymentIntentId: intent.id,
      amount,
      currency: CURRENCY,
    } satisfies CreateIntentResponse);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Couldn't start the payment.", 502);
  }
}
