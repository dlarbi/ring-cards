import {
  POSTERS,
  formatPrice,
  priceFor,
  type FinishId,
  type FrameId,
  type SizeId,
} from "./posters";

/**
 * Dedicated ad / campaign landing offers at `/offers/[slug]`.
 * New landers are data + creatives; checkout still prices from the catalog
 * (collection discount is a signed merchandise claim).
 */
export type LanderSlug =
  | "13x19-classic"
  | "13x19-classic-wall-mount"
  | "13x19-premium-framed"
  | "three-classic";

export type LanderKind = "single" | "collection";

export type LanderMediaShotId = "wall-hang" | "dims" | "kit";

export type LanderMediaShot = {
  id: LanderMediaShotId;
  /** Path under `public/` for share tags and plain `<img>` fallbacks. */
  src: string;
  alt: string;
  label: string;
  caption: string;
};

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
  /** Optional product-story stills (wall mount promo). */
  mediaShots?: readonly LanderMediaShot[];
};

const SIZE: SizeId = "s13x19";

/** Every sellable cover is available on offer landers. */
export const LANDER_CATALOG_POSTER_IDS: readonly string[] = POSTERS.map(poster => poster.id);

/** Default three-print set when the shopper has not changed the picks. */
export const COLLECTION_POSTER_IDS = ["boxing-1974", "kickline-91", "six-four-1993"] as const;

export const COLLECTION_PICK_COUNT = COLLECTION_POSTER_IDS.length;

const classicUnframed = priceFor(SIZE, "classic", "unframed");
const classicWallMount = priceFor(SIZE, "classic", "wall_mount");
const premiumFramed = priceFor(SIZE, "premium", "framed");
/** Keep in sync with SHIPPING_BY_SIZE.s13x19 in checkout.ts (avoid importing checkout here). */
const shipUnframed = 10;
const shipFramed = 23;
const shipWallMount = 10;
const collectionList = classicUnframed * COLLECTION_PICK_COUNT;
/** Bundle target keeps about a 22% set discount versus three list prints. */
const collectionTarget = 56;
const collectionDiscountCents = Math.round((collectionList - collectionTarget) * 100);

/** Wooden magnetic hanger stills for the classic 13×19 wall-mount promo lander. */
export const WALL_MOUNT_MEDIA: readonly LanderMediaShot[] = [
  {
    id: "wall-hang",
    src: "/media/wall-mount-promo/wall-hang.jpg",
    alt: "Ring Cards print hung with wooden magnetic wall mount bars on a yellow wall",
    label: "On the wall",
    caption: "Wooden magnetic bars hold the print flush. Cord hangs from one nail.",
  },
  {
    id: "dims",
    src: "/media/wall-mount-promo/dims-callout.jpg",
    alt: "Wall mount bar width 13 inches with 0.7 by 0.55 inch bar cross-section callout",
    label: "Size callout",
    caption: "Bars span 13″. Each bar is about 0.7″ tall and 0.55″ deep.",
  },
  {
    id: "kit",
    src: "/media/wall-mount-promo/kit-flatlay.jpg",
    alt: "Wall mount kit flatlay with magnetic wooden bars and hanging cord beside the print",
    label: "In the kit",
    caption: "Two magnetic bar pairs and a hanging cord. Clip the print, hang it up.",
  },
];

export const LANDERS: readonly LanderConfig[] = [
  {
    slug: "13x19-classic",
    kind: "single",
    offerId: "entry_13x19_classic",
    metaTitle: `13 × 19″ Classic print · ${formatPrice(classicUnframed)}`,
    metaDescription: `13 × 19″ Classic unframed Ring Cards print for ${formatPrice(classicUnframed)} plus shipping. Original vintage-inspired Muay Thai artwork.`,
    kicker: "Offer · Entry print",
    headline: "13 × 19″ Classic, unframed",
    subhead: "One cover on heavyweight matte stock. Rolled in a tube. Shipping added at checkout.",
    cta: `Add to bag · ${formatPrice(classicUnframed)}`,
    sizeId: SIZE,
    finishId: "classic",
    frameId: "unframed",
    posterIds: LANDER_CATALOG_POSTER_IDS,
    defaultPosterId: "boxing-1974",
    targetPrice: classicUnframed,
    listPrice: classicUnframed,
    discountCents: 0,
    shippingBlurb: `US and Canada add ${formatPrice(shipUnframed)} shipping per print at checkout.`,
    includes: ["13 × 19″ print", "Classic matte stock", "Shipped rolled in a tube"],
  },
  {
    slug: "13x19-classic-wall-mount",
    kind: "single",
    offerId: "entry_13x19_classic_wall_mount",
    metaTitle: `13 × 19″ Classic wall mounted · ${formatPrice(classicWallMount)}`,
    metaDescription: `13 × 19″ Classic Ring Cards print, wall mounted with wooden magnetic hanger bars, for ${formatPrice(classicWallMount)} plus shipping. Original vintage-inspired Muay Thai artwork.`,
    kicker: "Offer · Wall mounted print",
    headline: "13 × 19″ Classic, wall mounted",
    subhead:
      "One cover on heavyweight matte stock plus wooden magnetic hanger bars. Ready to hang. Shipping added at checkout.",
    cta: `Add to bag · ${formatPrice(classicWallMount)}`,
    sizeId: SIZE,
    finishId: "classic",
    frameId: "wall_mount",
    posterIds: LANDER_CATALOG_POSTER_IDS,
    defaultPosterId: "ring-shot-94",
    targetPrice: classicWallMount,
    listPrice: classicWallMount,
    discountCents: 0,
    shippingBlurb: `US and Canada add ${formatPrice(shipWallMount)} shipping per print at checkout.`,
    includes: [
      "13 × 19″ Classic print",
      "Wooden magnetic wall mount",
      "Hanging cord",
      "Ready to hang",
    ],
    mediaShots: WALL_MOUNT_MEDIA,
  },
  {
    slug: "13x19-premium-framed",
    kind: "single",
    offerId: "framed_13x19_premium",
    metaTitle: `13 × 19″ Premium framed · ${formatPrice(premiumFramed)}`,
    metaDescription: `13 × 19″ Premium Matte Ring Cards print in a black wood frame for ${formatPrice(premiumFramed)} plus shipping. Ready to hang.`,
    kicker: "Offer · Ready to hang",
    headline: "13 × 19″ Premium Matte, framed",
    subhead: "Museum-weight matte in a black wood frame. Ready to hang. Shipping added at checkout.",
    cta: `Add to bag · ${formatPrice(premiumFramed)}`,
    sizeId: SIZE,
    finishId: "premium",
    frameId: "framed",
    posterIds: LANDER_CATALOG_POSTER_IDS,
    defaultPosterId: "kickline-91",
    targetPrice: premiumFramed,
    listPrice: premiumFramed,
    discountCents: 0,
    shippingBlurb: `US and Canada add ${formatPrice(shipFramed)} shipping per print at checkout.`,
    includes: ["13 × 19″ Premium Matte print", "Black wood frame", "Ready to hang"],
  },
  {
    slug: "three-classic",
    kind: "collection",
    offerId: "collection_three_classic",
    metaTitle: `Three 13 × 19″ Classic prints · $${collectionTarget}`,
    metaDescription: `Three 13 × 19″ Classic unframed Ring Cards covers for $${collectionTarget} total merchandise. Bundle savings versus buying each print alone. Shipping added at checkout.`,
    kicker: "Offer · Three-print set",
    headline: `Three Classic covers for $${collectionTarget}`,
    subhead: `Three 13 × 19″ Classic unframed prints as one set. List would be ${formatPrice(collectionList)}. Shipping added at checkout.`,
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
    shippingBlurb: `US and Canada add ${formatPrice(shipUnframed)} shipping per print at checkout.`,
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
