import Stripe from "stripe";

let client: Stripe | null = null;

/** Rejects empty values and short placeholders like `sk_test_…` stubs. */
export function isStripeSecretKey(value: string | undefined): value is string {
  return Boolean(value && /^sk_(test|live)_[A-Za-z0-9]{16,}$/.test(value));
}

/**
 * Server-side Stripe client, created lazily so a missing key only fails the
 * payment routes rather than the whole build. The secret key stays on the server.
 */
export function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!isStripeSecretKey(key)) {
    throw new Error("STRIPE_SECRET_KEY is not set. Add it to .env.local (see APPLE_PAY_SETUP.md).");
  }
  if (!client) client = new Stripe(key);
  return client;
}

export function hasStripeSecret(): boolean {
  return isStripeSecretKey(process.env.STRIPE_SECRET_KEY);
}
