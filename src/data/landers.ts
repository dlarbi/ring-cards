import { priceFor, type FinishId, type FrameId, type SizeId } from "./posters";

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
  /** Selectable covers for single landers; fixed set for collection */
  posterIds: readonly string[];
  defaultPosterId: string;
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

/** Splash covers with strong colour variety (stay off onHero edits). */
export const COLLECTION_POSTER_IDS = ["boxing-1974", "kickline-91", "six-four-1993"] as const;

/** Covers a single-print lander can switch between without leaving the offer. */
export const SINGLE_LANDER_POSTER_IDS = [
  "boxing-1974",
  "kickline-91",
  "six-four-1993",
  "champion-green",
  "champ-muay-162",
] as const;

const classicUnframed = priceFor(SIZE, "classic", "unframed");
const premiumFramed = priceFor(SIZE, "premium", "framed");
const collectionList = classicUnframed * COLLECTION_POSTER_IDS.length;
const collectionTarget = 59;
const collectionDiscountCents = Math.round((collectionList - collectionTarget) * 100);

export const LANDERS: readonly LanderConfig[] = [
  {
    slug: "13x19-classic",
    kind: "single",
    offerId: "entry_13x19_classic",
    metaTitle: "13 × 19″ Classic print · $24.99",
    metaDescription:
      "13 × 19″ Classic unframed Ring Cards print for $24.99 delivered in the US with free standard shipping. Original vintage-inspired Muay Thai artwork.",
    kicker: "Offer · Entry print",
    headline: "13 × 19″ Classic, unframed",
    subhead: "One cover on heavyweight matte stock. Rolled in a tube. Free standard shipping in the US.",
    cta: "Add to bag · $24.99",
    sizeId: SIZE,
    finishId: "classic",
    frameId: "unframed",
    posterIds: SINGLE_LANDER_POSTER_IDS,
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
    metaTitle: "13 × 19″ Premium framed · $59.99",
    metaDescription:
      "13 × 19″ Premium Matte Ring Cards print in a black wood frame for $59.99 delivered in the US. Ready to hang. Free standard shipping.",
    kicker: "Offer · Ready to hang",
    headline: "13 × 19″ Premium Matte, framed",
    subhead: "Museum-weight matte in a black wood frame. Ready to hang. Free standard shipping in the US.",
    cta: "Add to bag · $59.99",
    sizeId: SIZE,
    finishId: "premium",
    frameId: "framed",
    posterIds: SINGLE_LANDER_POSTER_IDS,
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
    metaTitle: "Three 13 × 19″ Classic prints · $59",
    metaDescription:
      "Three 13 × 19″ Classic unframed Ring Cards covers for $59 total. Bundle savings versus buying each print alone. Free US standard shipping.",
    kicker: "Offer · Three-print set",
    headline: "Three Classic covers for $59",
    subhead: "Three 13 × 19″ Classic unframed prints as one set. List would be $74.97. Free standard shipping in the US.",
    cta: "Add the set · $59",
    sizeId: SIZE,
    finishId: "classic",
    frameId: "unframed",
    posterIds: COLLECTION_POSTER_IDS,
    defaultPosterId: COLLECTION_POSTER_IDS[0],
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
