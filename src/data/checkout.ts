import { POSTERS, SIZES, posterFor, priceFor, sizeFor, type SizeId } from "./posters";

export const MAX_QUANTITY = 10;

export type BagLine = { posterId: string; sizeId: SizeId; quantity: number };

export type ShippingMethodId = "standard" | "express";

export type ShippingMethod = {
  id: ShippingMethodId;
  label: string;
  description: string;
  price: number;
};

export const SHIPPING_METHODS: readonly ShippingMethod[] = [
  { id: "standard", label: "Standard", description: "Tracked, rolled in a tube", price: 8 },
  { id: "express", label: "Express", description: "Priority handling, tracked", price: 20 },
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

export type OrderLine = BagLine & { title: string; sizeLabel: string; unitPrice: number };

export type OrderTotals = {
  lines: OrderLine[];
  itemCount: number;
  subtotal: number;
  shipping: number;
  total: number;
};

export function isValidLine(line: unknown): line is BagLine {
  const candidate = line as Partial<BagLine> | null;
  return (
    POSTERS.some(poster => poster.id === candidate?.posterId) &&
    SIZES.some(size => size.id === candidate?.sizeId) &&
    Number.isInteger(candidate?.quantity) &&
    (candidate?.quantity ?? 0) >= 1 &&
    (candidate?.quantity ?? 0) <= MAX_QUANTITY
  );
}

/** Prices a bag from the catalog, so the page and the payment stub agree on every total. */
export function priceOrder(lines: readonly BagLine[], methodId: ShippingMethodId): OrderTotals {
  const priced = lines.map(line => ({
    ...line,
    title: posterFor(line.posterId)?.title ?? line.posterId,
    sizeLabel: sizeFor(line.sizeId).label,
    unitPrice: priceFor(line.sizeId),
  }));
  const subtotal = priced.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
  const shipping = priced.length > 0 ? shippingMethodFor(methodId).price : 0;
  return {
    lines: priced,
    itemCount: priced.reduce((sum, line) => sum + line.quantity, 0),
    subtotal,
    shipping,
    total: subtotal + shipping,
  };
}

export type PaymentRequest = {
  lines: BagLine[];
  shippingMethod: ShippingMethodId;
  address: ShippingAddress;
  /** Stand-in for the Apple Pay payment token; the stub only checks that it is present. */
  paymentToken: string;
};

export type Order = OrderTotals & {
  id: string;
  createdAt: string;
  address: ShippingAddress;
  shippingMethod: ShippingMethodId;
  payment: { method: "apple_pay"; card: string; isSimulated: true };
};

export type PaymentResponse = { status: "succeeded"; order: Order } | { status: "failed"; message: string };
