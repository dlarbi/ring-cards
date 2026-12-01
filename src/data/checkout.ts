import {
  FINISHES,
  FRAMES,
  POSTERS,
  SIZES,
  finishFor,
  frameFor,
  posterFor,
  priceFor,
  sizeFor,
  type FinishId,
  type FrameId,
  type SizeId,
} from "./posters";

export const MAX_QUANTITY = 10;

export type BagLine = {
  posterId: string;
  sizeId: SizeId;
  finishId: FinishId;
  frameId: FrameId;
  quantity: number;
};

/** Only standard shipping is offered; kept as a typed id for orders/API payloads. */
export type ShippingMethodId = "standard";

export type ShippingMethod = {
  id: ShippingMethodId;
  label: string;
  description: string;
};

export const SHIPPING_METHODS: readonly ShippingMethod[] = [
  { id: "standard", label: "Standard", description: "Tracked · tube or box by finish" },
];

/**
 * Size-based shipping (USD per print unit) — same rate framed or unframed.
 *
 * Anchors from Dean: ~11×19 → $15, 30×40 → $89 (framing already included; no
 * separate handling surcharge). A3 is the 11×19-class pin; A2/A1 interpolate by
 * long-edge inches; A4 floors at $12.
 *
 * Multi-item bags: **sum per unit** (quantity × rate for each line).
 */
export const SHIPPING_BY_SIZE: Record<SizeId, number> = {
  a4: 12,
  a3: 15,
  a2: 37,
  a1: 67,
  s30x40: 89,
};

/** @deprecated Use SHIPPING_BY_SIZE — same table, framed or unframed. */
export const UNFRAMED_SHIPPING_BY_SIZE = SHIPPING_BY_SIZE;

/** Per-unit shipping for one size (frame does not change the rate). */
export function unitShipping(sizeId: SizeId, _frameId?: FrameId): number {
  return SHIPPING_BY_SIZE[sizeId] ?? SHIPPING_BY_SIZE.a3;
}

export const COUNTRIES = [
  { value: "US", label: "United States" },
  { value: "CA", label: "Canada" },
  { value: "GB", label: "United Kingdom" },
  { value: "IE", label: "Ireland" },
  { value: "FR", label: "France" },
  { value: "DE", label: "Germany" },
  { value: "NL", label: "Netherlands" },
  { value: "TH", label: "Thailand" },
  { value: "JP", label: "Japan" },
  { value: "AU", label: "Australia" },
] as const;

export type CountryCode = (typeof COUNTRIES)[number]["value"];

export type ShippingAddress = {
  email: string;
  name: string;
  line1: string;
  line2: string;
  city: string;
  region: string;
  postalCode: string;
  country: CountryCode;
};

export type ShippingField = keyof ShippingAddress;

export const EMPTY_ADDRESS: ShippingAddress = {
  email: "",
  name: "",
  line1: "",
  line2: "",
  city: "",
  region: "",
  postalCode: "",
  country: "US",
};

const OPTIONAL_FIELDS: readonly ShippingField[] = ["line2"];
const MAX_FIELD_LENGTH = 120;

/** Field → message for whatever is missing or malformed; empty when the address can ship. */
export function addressProblems(address: ShippingAddress): Partial<Record<ShippingField, string>> {
  const problems: Partial<Record<ShippingField, string>> = {};
  for (const field of Object.keys(EMPTY_ADDRESS) as ShippingField[]) {
    const value = address[field]?.trim() ?? "";
    if (!value && !OPTIONAL_FIELDS.includes(field)) problems[field] = "Required";
    else if (value.length > MAX_FIELD_LENGTH) problems[field] = "Too long";
  }
  if (!problems.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address.email.trim())) {
    problems.email = "Enter an email like name@example.com";
  }
  if (!COUNTRIES.some(country => country.value === address.country)) problems.country = "Choose a country";
  return problems;
}

export function shippingMethodFor(id: ShippingMethodId): ShippingMethod {
  return SHIPPING_METHODS.find(method => method.id === id) ?? SHIPPING_METHODS[0];
}

export function countryLabel(code: CountryCode): string {
  return COUNTRIES.find(country => country.value === code)?.label ?? code;
}

export type OrderLine = BagLine & {
  title: string;
  sizeLabel: string;
  finishLabel: string;
  frameLabel: string;
  unitPrice: number;
};

export type OrderTotals = {
  lines: OrderLine[];
  itemCount: number;
  subtotal: number;
  shipping: number;
  /** Always 0 — framing is baked into SHIPPING_BY_SIZE, not a surcharge. */
  handling: number;
  total: number;
};

export function isValidLine(line: unknown): line is BagLine {
  const candidate = line as Partial<BagLine> | null;
  return (
    POSTERS.some(poster => poster.id === candidate?.posterId) &&
    SIZES.some(size => size.id === candidate?.sizeId) &&
    FINISHES.some(finish => finish.id === candidate?.finishId) &&
    FRAMES.some(frame => frame.id === candidate?.frameId) &&
    Number.isInteger(candidate?.quantity) &&
    (candidate?.quantity ?? 0) >= 1 &&
    (candidate?.quantity ?? 0) <= MAX_QUANTITY
  );
}

/** Prices a bag from the catalog, so the page and the payment routes agree on every total. */
export function priceOrder(lines: readonly BagLine[], methodId: ShippingMethodId = "standard"): OrderTotals {
  void methodId; // only standard exists; kept for call-site / payload compatibility
  const priced = lines.map(line => ({
    ...line,
    title: posterFor(line.posterId)?.title ?? line.posterId,
    sizeLabel: sizeFor(line.sizeId).label,
    finishLabel: finishFor(line.finishId).label,
    frameLabel: frameFor(line.frameId).label,
    unitPrice: priceFor(line.sizeId, line.finishId, line.frameId),
  }));
  const subtotal = priced.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);

  // Sum per unit (margin-safe). Server + checkout UI both call this — never trust a client shipping total.
  let shipping = 0;
  for (const line of priced) {
    shipping += unitShipping(line.sizeId, line.frameId) * line.quantity;
  }
  if (priced.length === 0) shipping = 0;

  return {
    lines: priced,
    itemCount: priced.reduce((sum, line) => sum + line.quantity, 0),
    subtotal,
    shipping,
    handling: 0,
    total: subtotal + shipping,
  };
}

/** Stripe charges in the smallest currency unit; USD prices are dollars, so ×100 to cents. */
export const CURRENCY = "usd";
export const toMinorUnits = (amount: number) => Math.round(amount * 100);

/** The bag and address the client sends to the payment routes. */
export type CheckoutPayload = {
  lines: BagLine[];
  shippingMethod: ShippingMethodId;
  address: ShippingAddress;
};

/** Finalising a payment also carries the PaymentIntent the wallet authorised. */
export type FinalizeRequest = CheckoutPayload & { paymentIntentId: string };

export type CreateIntentResponse =
  | { status: "ready"; clientSecret: string; paymentIntentId: string; amount: number; currency: string }
  | { status: "failed"; message: string };

export type FinalizeResponse =
  | { status: "succeeded"; order: Order }
  | { status: "failed"; message: string };

export type Order = OrderTotals & {
  id: string;
  createdAt: string;
  address: ShippingAddress;
  shippingMethod: ShippingMethodId;
  payment: {
    /** Wallet that authorised the charge, e.g. "Apple Pay" or "Google Pay". */
    wallet: string;
    /** Card network brand, e.g. "Visa". */
    brand: string;
    /** Last four digits of the card behind the wallet. */
    last4: string;
  };
};

type ValidCheckout = {
  ok: true;
  lines: BagLine[];
  shippingMethod: ShippingMethodId;
  address: ShippingAddress;
  totals: OrderTotals;
};

/**
 * Shared server-side guard for the payment routes: checks the bag and address,
 * prices them from the catalog, and returns the trusted totals. Both the
 * intent and finalise routes price here so the amount is never taken from the client.
 */
export function validateCheckout(body: Partial<CheckoutPayload>): ValidCheckout | { ok: false; message: string } {
  const lines = Array.isArray(body.lines) ? body.lines : [];
  if (lines.length === 0) return { ok: false, message: "The bag is empty." };
  if (!lines.every(isValidLine)) return { ok: false, message: "The bag has a poster or size we don't sell." };

  // Default to standard; reject any other method id (express removed).
  const requested = body.shippingMethod;
  if (requested != null && requested !== "standard") {
    return { ok: false, message: "Choose a delivery option." };
  }
  const shippingMethod: ShippingMethodId = "standard";

  const address: ShippingAddress = { ...EMPTY_ADDRESS };
  for (const field of Object.keys(EMPTY_ADDRESS) as ShippingField[]) {
    const value = body.address?.[field];
    if (typeof value === "string") Object.assign(address, { [field]: value.trim() });
  }
  if (Object.keys(addressProblems(address)).length > 0) return { ok: false, message: "The shipping address is incomplete." };

  return { ok: true, lines: lines as BagLine[], shippingMethod, address, totals: priceOrder(lines as BagLine[], shippingMethod) };
}
