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
import { migrateSizeId } from "./legacy";
import { bagMatchesCollectionLander, offerLineFingerprint, type OfferCampaignId, type OfferClaim } from "./offers";
import { DELIVERY_MAX_DAYS } from "./policies";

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
  {
    id: "standard",
    label: "Standard",
    description: `Tracked · US & Canada only · arrives within ${DELIVERY_MAX_DAYS} days`,
  },
];

/**
 * Size-based shipping (USD per print unit) — same rate framed or unframed.
 *
 * Charged rates ≈ Gelato US ship + $5 (framed quotes 2026-12-05): A2 $21.90 → $27,
 * A1 near 24×32″ $29.90 → $35, 30×40 $40.90 → $46. A4 / 13 × 19 stay $12 / $15
 * for Canada (below Gelato+$5 so Canada does not get more expensive). United
 * States A4 and 13 × 19 lines charge $0 at checkout (see unitShipping); Canada
 * and large sizes always use this table.
 *
 * Multi-item bags: **sum per unit** (quantity × rate for each line).
 */
export const SHIPPING_BY_SIZE: Record<SizeId, number> = {
  a4: 12,
  s13x19: 15,
  a2: 27,
  a1: 35,
  s30x40: 46,
};

/** Sizes that ship free to the United States (every finish and frame). */
export const FREE_US_SHIPPING_SIZES: readonly SizeId[] = ["a4", "s13x19"];

/** @deprecated Use SHIPPING_BY_SIZE — same table, framed or unframed. */
export const UNFRAMED_SHIPPING_BY_SIZE = SHIPPING_BY_SIZE;

/** Catalog rate before country rules (Canada and large US sizes). */
export function catalogShipping(sizeId: SizeId): number {
  return SHIPPING_BY_SIZE[sizeId] ?? SHIPPING_BY_SIZE.s13x19;
}

/** Per-unit shipping for one size at a destination (frame does not change the rate). */
export function unitShipping(sizeId: SizeId, _frameId?: FrameId, country: CountryCode = "US"): number {
  if (country === "US" && FREE_US_SHIPPING_SIZES.includes(sizeId)) return 0;
  return catalogShipping(sizeId);
}

/** Ships to the United States and Canada only. */
export const COUNTRIES = [
  { value: "US", label: "United States" },
  { value: "CA", label: "Canada" },
] as const;

/** Shop contact — shown in footer and checkout. */
export const CONTACT_EMAIL = "americancomputercorporation@proton.me";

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

/** Shared email check for checkout and giveaway entry. */
export function emailProblem(email: string): string | undefined {
  const value = email.trim();
  if (!value) return "Required";
  if (value.length > MAX_FIELD_LENGTH) return "Too long";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Enter an email like name@example.com";
  return undefined;
}

/** Field → message for whatever is missing or malformed; empty when the address can ship. */
export function addressProblems(address: ShippingAddress): Partial<Record<ShippingField, string>> {
  const problems: Partial<Record<ShippingField, string>> = {};
  for (const field of Object.keys(EMPTY_ADDRESS) as ShippingField[]) {
    const value = address[field]?.trim() ?? "";
    if (!value && !OPTIONAL_FIELDS.includes(field)) problems[field] = "Required";
    else if (value.length > MAX_FIELD_LENGTH) problems[field] = "Too long";
  }
  const emailIssue = emailProblem(address.email);
  if (emailIssue) problems.email = emailIssue;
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
  /** Merchandise discount applied to this line (dollars), if any. */
  discount: number;
};

export type OrderTotals = {
  lines: OrderLine[];
  itemCount: number;
  subtotal: number;
  /** Sum of merchandise discounts (positive dollars). */
  discount: number;
  shipping: number;
  /** Always 0 — framing is baked into SHIPPING_BY_SIZE, not a surcharge. */
  handling: number;
  total: number;
  offerCampaignId?: OfferCampaignId;
};

export function isValidLine(line: unknown): line is BagLine {
  const candidate = line as Partial<BagLine> | null;
  const sizeId = typeof candidate?.sizeId === "string" ? migrateSizeId(candidate.sizeId) : undefined;
  return (
    POSTERS.some(poster => poster.id === candidate?.posterId) &&
    sizeId != null &&
    SIZES.some(size => size.id === sizeId) &&
    FINISHES.some(finish => finish.id === candidate?.finishId) &&
    FRAMES.some(frame => frame.id === candidate?.frameId) &&
    Number.isInteger(candidate?.quantity) &&
    (candidate?.quantity ?? 0) >= 1 &&
    (candidate?.quantity ?? 0) <= MAX_QUANTITY
  );
}

/** Normalize a bag line: migrate retired A3 size ids onto 13 × 19. */
export function normalizeBagLine(line: BagLine): BagLine {
  const sizeId = migrateSizeId(line.sizeId) ?? line.sizeId;
  return { ...line, sizeId };
}

export type DeliveredBreakdown = {
  print: number;
  shipping: number;
  total: number;
};

/** Print, shipping, and delivered total for one selection at a destination. */
export function deliveredPrice(
  sizeId: SizeId,
  finishId: FinishId,
  frameId: FrameId,
  quantity = 1,
  country: CountryCode = "US",
): DeliveredBreakdown {
  const print = priceFor(sizeId, finishId, frameId) * quantity;
  const shipping = unitShipping(sizeId, frameId, country) * quantity;
  return { print, shipping, total: print + shipping };
}

type PriceOrderOptions = {
  country?: CountryCode;
  offer?: OfferClaim | null;
};

/**
 * Prices a bag from the catalog, so the page and the payment routes agree on every total.
 * Shipping follows destination country. At most one merchandise offer may apply.
 */
export function priceOrder(
  lines: readonly BagLine[],
  methodId: ShippingMethodId = "standard",
  options: PriceOrderOptions = {},
): OrderTotals {
  void methodId; // only standard exists; kept for call-site / payload compatibility
  const country = options.country ?? "US";
  const offer = options.offer ?? null;

  const priced: OrderLine[] = lines.map(raw => {
    const line = normalizeBagLine(raw);
    return {
      ...line,
      title: posterFor(line.posterId)?.title ?? line.posterId,
      sizeLabel: sizeFor(line.sizeId).label,
      finishLabel: finishFor(line.finishId).label,
      frameLabel: frameFor(line.frameId).label,
      unitPrice: priceFor(line.sizeId, line.finishId, line.frameId),
      discount: 0,
    };
  });

  let discount = 0;
  let offerCampaignId: OfferCampaignId | undefined;
  if (offer?.campaignId === "lander_collection" && offer.landerSlug && offer.posterIds?.length) {
    if (bagMatchesCollectionLander(priced, offer.landerSlug, offer.posterIds) && offer.discountCents > 0) {
      const dollars = offer.discountCents / 100;
      priced[0].discount = dollars;
      discount = dollars;
      offerCampaignId = offer.campaignId;
    }
  } else if (offer) {
    const match = priced.find(
      line =>
        offerLineFingerprint(line) === offer.lineFingerprint &&
        line.quantity === 1 &&
        line.finishId === "classic" &&
        line.frameId === "unframed" &&
        (line.sizeId === "a4" || line.sizeId === "s13x19"),
    );
    if (match) {
      const dollars = offer.discountCents / 100;
      match.discount = dollars;
      discount = dollars;
      offerCampaignId = offer.campaignId;
    }
  }

  const subtotal = priced.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);

  // Sum per unit (margin-safe). Server + checkout UI both call this — never trust a client shipping total.
  let shipping = 0;
  for (const line of priced) {
    shipping += unitShipping(line.sizeId, line.frameId, country) * line.quantity;
  }
  if (priced.length === 0) shipping = 0;

  const merchandise = Math.max(0, subtotal - discount);

  return {
    lines: priced,
    itemCount: priced.reduce((sum, line) => sum + line.quantity, 0),
    subtotal,
    discount,
    shipping,
    handling: 0,
    total: merchandise + shipping,
    offerCampaignId,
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
  /** Optional signed merchandise offer from /api/offers/quote. */
  offer?: OfferClaim | null;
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
  offer: OfferClaim | null;
};

/**
 * Shared server-side guard for the payment routes: checks the bag and address,
 * prices them from the catalog, and returns the trusted totals. Both the
 * intent and finalise routes price here so the amount is never taken from the client.
 */
export function validateCheckout(body: Partial<CheckoutPayload>): ValidCheckout | { ok: false; message: string } {
  const rawLines = Array.isArray(body.lines) ? body.lines : [];
  if (rawLines.length === 0) return { ok: false, message: "The bag is empty." };
  if (!rawLines.every(isValidLine)) return { ok: false, message: "The bag has a poster or size we don't sell." };
  const lines = rawLines.map(line => normalizeBagLine(line as BagLine));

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

  // Offer HMAC verification happens in the pay routes (server-only) before pricing.
  const offer = body.offer ?? null;
  const totals = priceOrder(lines, shippingMethod, { country: address.country, offer });
  if (offer && totals.discount <= 0) {
    return { ok: false, message: "The offer no longer matches the bag." };
  }

  return {
    ok: true,
    lines,
    shippingMethod,
    address,
    offer,
    totals,
  };
}
