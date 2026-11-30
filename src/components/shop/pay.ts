import type { CheckoutPayload, FinalizeResponse, Order } from "@/data/checkout";

const PENDING_KEY = "ring-cards.pending-checkout.v1";

/** Stashes the bag + address so a redirect-based return can still build the receipt. */
export function savePendingCheckout(payload: CheckoutPayload) {
  try {
    window.sessionStorage.setItem(PENDING_KEY, JSON.stringify(payload));
  } catch {
    // Storage can be refused; the inline success path doesn't need it.
  }
}

export function readPendingCheckout(): CheckoutPayload | null {
  try {
    const raw = window.sessionStorage.getItem(PENDING_KEY);
    return raw ? (JSON.parse(raw) as CheckoutPayload) : null;
  } catch {
    return null;
  }
}

export function clearPendingCheckout() {
  try {
    window.sessionStorage.removeItem(PENDING_KEY);
  } catch {
    // Ignore; a stale entry is harmless and overwritten on the next checkout.
  }
}

/** Asks the server to verify the PaymentIntent and turn it into an order. */
export async function finalizeOrder(paymentIntentId: string, payload: CheckoutPayload): Promise<Order> {
  const response = await fetch("/api/pay", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...payload, paymentIntentId }),
  });
  const result = (await response.json()) as FinalizeResponse;
  if (result.status !== "succeeded") throw new Error(result.message || "The payment couldn't be confirmed.");
  return result.order;
}
