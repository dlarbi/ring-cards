import { loadStripe, type Stripe } from "@stripe/stripe-js";

const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;

/** Rejects empty values and short placeholders like `pk_test_…` stubs. */
export function isStripePublishableKey(value: string | undefined): value is string {
  return Boolean(value && /^pk_(test|live)_[A-Za-z0-9]{16,}$/.test(value));
}

let promise: Promise<Stripe | null> | null = null;

/** Loads Stripe.js once in the browser. Resolves to null when the key is missing. */
export function getStripePromise(): Promise<Stripe | null> {
  if (!isStripePublishableKey(publishableKey)) return Promise.resolve(null);
  if (!promise) {
    // Hide the sandbox “stripe Développeurs” inspector overlay on preview tunnels.
    promise = loadStripe(publishableKey, {
      developerTools: { assistant: { enabled: false } },
    });
  }
  return promise;
}

export const hasStripePublishableKey = isStripePublishableKey(publishableKey);
