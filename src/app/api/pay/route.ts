import {
  EMPTY_ADDRESS,
  SHIPPING_METHODS,
  addressProblems,
  isValidLine,
  priceOrder,
  type Order,
  type PaymentRequest,
  type PaymentResponse,
  type ShippingAddress,
} from "@/data/checkout";

/** Long enough for the wallet sheet's processing state to read as real. */
const PROCESSING_MS = 900;

const fail = (message: string, status = 400) =>
  Response.json({ status: "failed", message } satisfies PaymentResponse, { status });

/**
 * Payment stub for the demo checkout. It never contacts Apple or a card network:
 * it validates the bag and address, prices them from the catalog and approves.
 */
export async function POST(request: Request) {
  let body: Partial<PaymentRequest>;
  try {
    body = await request.json();
  } catch {
    return fail("Send the order as JSON.");
  }

  const lines = Array.isArray(body.lines) ? body.lines : [];
  if (lines.length === 0) return fail("The bag is empty.");
  if (!lines.every(isValidLine)) return fail("The bag has a poster or size we don't sell.");

  const shippingMethod = SHIPPING_METHODS.find(method => method.id === body.shippingMethod)?.id;
  if (!shippingMethod) return fail("Choose a delivery option.");

  const address: ShippingAddress = { ...EMPTY_ADDRESS };
  for (const field of Object.keys(EMPTY_ADDRESS) as (keyof ShippingAddress)[]) {
    const value = body.address?.[field];
    if (typeof value === "string") Object.assign(address, { [field]: value.trim() });
  }
  if (Object.keys(addressProblems(address)).length > 0) return fail("The shipping address is incomplete.");

  if (typeof body.paymentToken !== "string" || !body.paymentToken) return fail("Apple Pay didn't send a token.", 402);

  await new Promise(resolve => setTimeout(resolve, PROCESSING_MS));

  const order: Order = {
    ...priceOrder(lines, shippingMethod),
    id: `RC-${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
    createdAt: new Date().toISOString(),
    address,
    shippingMethod,
    payment: { method: "apple_pay", card: "Demo card •••• 4242", isSimulated: true },
  };

  return Response.json({ status: "succeeded", order } satisfies PaymentResponse);
}
