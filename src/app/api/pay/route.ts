import type Stripe from "stripe";
import {
  toMinorUnits,
  validateCheckout,
  type FinalizeRequest,
  type FinalizeResponse,
  type Order,
} from "@/data/checkout";
import { verifyOfferClaim } from "@/data/offers-server";
import { getStripe, hasStripeSecret } from "@/lib/stripe";

const fail = (message: string, status = 400) =>
  Response.json({ status: "failed", message } satisfies FinalizeResponse, { status });

const WALLET_LABELS: Record<string, string> = {
  apple_pay: "Apple Pay",
  google_pay: "Google Pay",
  link: "Link",
};

const BRAND_LABELS: Record<string, string> = {
  visa: "Visa",
  mastercard: "Mastercard",
  amex: "Amex",
  discover: "Discover",
  diners: "Diners Club",
  jcb: "JCB",
  unionpay: "UnionPay",
};

function labelBrand(brand: string | null | undefined): string {
  if (!brand) return "Card";
  return BRAND_LABELS[brand] ?? brand.charAt(0).toUpperCase() + brand.slice(1);
}

/**
 * Finalises a checkout after the wallet (Apple Pay / Google Pay) authorises it.
 * It re-prices the bag from the catalog, then confirms with Stripe that the
 * PaymentIntent actually succeeded and collected that exact amount before it
 * builds the receipt — the order is only ever created from verified facts.
 */
export async function POST(request: Request) {
  if (!hasStripeSecret()) return fail("Payments aren't configured yet.", 503);

  let body: Partial<FinalizeRequest>;
  try {
    body = await request.json();
  } catch {
    return fail("Send the order as JSON.");
  }

  if (typeof body.paymentIntentId !== "string" || !body.paymentIntentId) {
    return fail("The payment reference is missing.", 402);
  }

  let offer = body.offer ?? null;
  if (offer) {
    const lines = Array.isArray(body.lines) ? body.lines : [];
    const country = body.address?.country === "CA" ? "CA" : "US";
    const verified = verifyOfferClaim(offer, lines as FinalizeRequest["lines"], country);
    if (!verified.ok) return fail(verified.message);
    offer = verified.claim;
  }

  const checkout = validateCheckout({ ...body, offer });
  if (!checkout.ok) return fail(checkout.message);

  const { totals, address, shippingMethod } = checkout;

  let intent: Stripe.PaymentIntent;
  try {
    const stripe = getStripe();
    intent = await stripe.paymentIntents.retrieve(body.paymentIntentId, { expand: ["latest_charge"] });
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Couldn't check the payment.", 502);
  }

  if (intent.status !== "succeeded") return fail("Payment didn't go through.", 402);
  if (intent.amount_received !== toMinorUnits(totals.total)) {
    return fail("The amount paid doesn't match the order.", 409);
  }

  const charge = typeof intent.latest_charge === "object" ? intent.latest_charge : null;
  const card = charge?.payment_method_details?.card ?? null;

  const order: Order = {
    ...totals,
    // Derived from the intent so re-finalising the same payment yields the same receipt.
    id: `RC-${intent.id.slice(-6).toUpperCase()}`,
    createdAt: new Date(intent.created * 1000).toISOString(),
    address,
    shippingMethod,
    payment: {
      wallet: WALLET_LABELS[card?.wallet?.type ?? ""] ?? "Card",
      brand: labelBrand(card?.brand),
      last4: card?.last4 ?? "",
    },
  };

  // Customer email receipts come from Stripe in *live* mode via receipt_email on
  // the PaymentIntent (set at intent create) + Dashboard Customer emails toggle.
  return Response.json({ status: "succeeded", order } satisfies FinalizeResponse);
}
