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

export type ShippingMethodId = "standard" | "express";

export type ShippingMethod = {
  id: ShippingMethodId;
  label: string;
  description: string;
  price: number;
  /** Added per framed print, which ships boxed rather than rolled. */
  framedHandling: number;
};

export const SHIPPING_METHODS: readonly ShippingMethod[] = [
  { id: "standard", label: "Standard", description: "Tracked, rolled in a tube", price: 8, framedHandling: 15 },
  { id: "express", label: "Express", description: "Priority handling, tracked", price: 20, framedHandling: 25 },
];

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
  /** Framed prints ship boxed; this is their added handling, 0 when nothing is framed. */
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
export function priceOrder(lines: readonly BagLine[], methodId: ShippingMethodId): OrderTotals {
  const priced = lines.map(line => ({
    ...line,
    title: posterFor(line.posterId)?.title ?? line.posterId,
    sizeLabel: sizeFor(line.sizeId).label,
    finishLabel: finishFor(line.finishId).label,
    frameLabel: frameFor(line.frameId).label,
    unitPrice: priceFor(line.sizeId, line.finishId, line.frameId),
  }));
  const subtotal = priced.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
  const method = shippingMethodFor(methodId);
  const framedUnits = priced.reduce((sum, line) => (line.frameId === "framed" ? sum + line.quantity : sum), 0);
  const shipping = priced.length > 0 ? method.price : 0;
  const handling = framedUnits * method.framedHandling;
  return {
    lines: priced,
    itemCount: priced.reduce((sum, line) => sum + line.quantity, 0),
    subtotal,
    shipping,
    handling,
    total: subtotal + shipping + handling,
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
  | { status: "succeeded"; order: Order; emailSent?: boolean }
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

  const shippingMethod = SHIPPING_METHODS.find(method => method.id === body.shippingMethod)?.id;
  if (!shippingMethod) return { ok: false, message: "Choose a delivery option." };

  const address: ShippingAddress = { ...EMPTY_ADDRESS };
  for (const field of Object.keys(EMPTY_ADDRESS) as ShippingField[]) {
    const value = body.address?.[field];
    if (typeof value === "string") Object.assign(address, { [field]: value.trim() });
  }
  if (Object.keys(addressProblems(address)).length > 0) return { ok: false, message: "The shipping address is incomplete." };

  return { ok: true, lines: lines as BagLine[], shippingMethod, address, totals: priceOrder(lines as BagLine[], shippingMethod) };
}
