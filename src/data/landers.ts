import { POSTERS, formatPrice, priceFor, type FinishId, type FrameId, type SizeId } from "./posters";

/**
 * Dedicated ad / campaign landing offers at `/offers/[slug]`.
 * New landers are data + creatives; checkout still prices from the catalog
 * (collection discount is a signed merchandise claim).
 */
export type LanderSlug = "13x19-classic" | "13x19-premium-framed" | "three-classic";

export type LanderKind = "single" | "collection";

export type LanderConfig = {
  slug: LanderSlug;
  kind: LanderKind;
  /** Stable id for GA / survey attribution */
  offerId: string;
  metaTitle: string;
  metaDescription: string;
  kicker: string;
  headline: string;
  subhead: string;
  cta: string;
  sizeId: SizeId;
  finishId: FinishId;
  frameId: FrameId;
  /** Full sellable catalog shoppers can pick from on this lander */
  posterIds: readonly string[];
  defaultPosterId: string;
  /** Collection only: how many distinct covers to pick */
  pickCount?: number;
  /** Collection only: starting selection (length must equal pickCount) */
  defaultPosterIds?: readonly string[];
  /** Merchandise total shown on the lander (USD) */
  targetPrice: number;
  /** List merchandise before any collection discount */
  listPrice: number;
  /** Collection only: merchandise discount in cents so bag hits targetPrice */
  discountCents: number;
  shippingBlurb: string;
  includes: readonly string[];
};

const SIZE: SizeId = "s13x19";

/** Every sellable cover is available on offer landers. */
export const LANDER_CATALOG_POSTER_IDS: readonly string[] = POSTERS.map(poster => poster.id);

/** Default three-print set when the shopper has not changed the picks. */
export const COLLECTION_POSTER_IDS = ["boxing-1974", "kickline-91", "six-four-1993"] as const;

export const COLLECTION_PICK_COUNT = COLLECTION_POSTER_IDS.length;

const classicUnframed = priceFor(SIZE, "classic", "unframed");
const premiumFramed = priceFor(SIZE, "premium", "framed");
const collectionList = classicUnframed * COLLECTION_PICK_COUNT;
/** Bundle target keeps about a 20% set discount versus three list prints. */
const collectionTarget = 69;
const collectionDiscountCents = Math.round((collectionList - collectionTarget) * 100);

export const LANDERS: readonly LanderConfig[] = [
  {
    slug: "13x19-classic",
    kind: "single",
    offerId: "entry_13x19_classic",
    metaTitle: `13 × 19″ Classic print · ${formatPrice(classicUnframed)}`,
    metaDescription: `13 × 19″ Classic unframed Ring Cards print for ${formatPrice(classicUnframed)} delivered in the US with free standard shipping. Original vintage-inspired Muay Thai artwork.`,
    kicker: "Offer · Entry print",
    headline: "13 × 19″ Classic, unframed",
    subhead: "One cover on heavyweight matte stock. Rolled in a tube. Free standard shipping in the US.",
    cta: `Add to bag · ${formatPrice(classicUnframed)}`,
    sizeId: SIZE,
    finishId: "classic",
    frameId: "unframed",
    posterIds: LANDER_CATALOG_POSTER_IDS,
    defaultPosterId: "boxing-1974",
    targetPrice: classicUnframed,
    listPrice: classicUnframed,
    discountCents: 0,
    shippingBlurb: "US: free standard shipping. Canada adds $15 at checkout.",
    includes: ["13 × 19″ print", "Classic matte stock", "Shipped rolled in a tube"],
  },
  {
    slug: "13x19-premium-framed",
    kind: "single",
    offerId: "framed_13x19_premium",
    metaTitle: `13 × 19″ Premium framed · ${formatPrice(premiumFramed)}`,
    metaDescription: `13 × 19″ Premium Matte Ring Cards print in a black wood frame for ${formatPrice(premiumFramed)} delivered in the US. Ready to hang. Free standard shipping.`,
    kicker: "Offer · Ready to hang",
    headline: "13 × 19″ Premium Matte, framed",
    subhead: "Museum-weight matte in a black wood frame. Ready to hang. Free standard shipping in the US.",
    cta: `Add to bag · ${formatPrice(premiumFramed)}`,
    sizeId: SIZE,
    finishId: "premium",
    frameId: "framed",
    posterIds: LANDER_CATALOG_POSTER_IDS,
    defaultPosterId: "kickline-91",
    targetPrice: premiumFramed,
    listPrice: premiumFramed,
    discountCents: 0,
    shippingBlurb: "US: free standard shipping. Canada adds $15 at checkout.",
    includes: ["13 × 19″ Premium Matte print", "Black wood frame", "Ready to hang"],
  },
  {
    slug: "three-classic",
    kind: "collection",
    offerId: "collection_three_classic",
    metaTitle: `Three 13 × 19″ Classic prints · $${collectionTarget}`,
    metaDescription: `Three 13 × 19″ Classic unframed Ring Cards covers for $${collectionTarget} total. Bundle savings versus buying each print alone. Free US standard shipping.`,
    kicker: "Offer · Three-print set",
    headline: `Three Classic covers for $${collectionTarget}`,
    subhead: `Three 13 × 19″ Classic unframed prints as one set. List would be ${formatPrice(collectionList)}. Free standard shipping in the US.`,
    cta: `Add the set · $${collectionTarget}`,
    sizeId: SIZE,
    finishId: "classic",
    frameId: "unframed",
    posterIds: LANDER_CATALOG_POSTER_IDS,
    defaultPosterId: COLLECTION_POSTER_IDS[0],
    pickCount: COLLECTION_PICK_COUNT,
    defaultPosterIds: COLLECTION_POSTER_IDS,
    targetPrice: collectionTarget,
    listPrice: collectionList,
    discountCents: collectionDiscountCents,
    shippingBlurb: "US: free standard shipping on all three. Canada adds $15 per print at checkout.",
    includes: [
      "Three 13 × 19″ Classic prints",
      "Unframed, rolled in tubes",
      `Set price $${collectionTarget} (save $${(collectionDiscountCents / 100).toFixed(2)})`,
    ],
  },
];

export function landerFor(slug: string): LanderConfig | undefined {
  return LANDERS.find(lander => lander.slug === slug);
}

export function landerPath(lander: LanderConfig): string {
  return `/offers/${lander.slug}`;
}

export const LANDER_SLUGS = LANDERS.map(lander => lander.slug);

/** Sorted bag fingerprint for collection claims (qty 1 each). */
export function collectionBagFingerprint(
  posterIds: readonly string[],
  sizeId: SizeId,
  finishId: FinishId,
  frameId: FrameId,
): string {
  return [...posterIds]
    .slice()
    .sort()
    .map(posterId => `${posterId}|${sizeId}|${finishId}|${frameId}`)
    .join(";");
}

/** How many distinct covers a collection lander expects in the bag. */
export function collectionPickCount(lander: LanderConfig): number {
  return lander.pickCount ?? lander.defaultPosterIds?.length ?? 0;
}
