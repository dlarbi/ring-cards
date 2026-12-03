import { DEFAULT_FINISH, POSTERS, formatPrice, priceFor, type Poster } from "@/data/posters";
import { variantFor, variantPath, variantPrice, type Variant } from "@/data/variants";

export const COLLECTION_SLUGS = [
  "framed-muay-thai-posters",
  "muay-thai-gym-wall-art",
  "muay-thai-gifts",
] as const;

export type CollectionSlug = (typeof COLLECTION_SLUGS)[number];

export type Collection = {
  slug: CollectionSlug;
  /** Browser tab and share title (without site name suffix). */
  title: string;
  h1: string;
  intro: string;
  description: string;
  /** Variant URL each catalog tile opens. */
  tileVariantKey: string;
  /** Price line on each tile — collection-specific, not the global catalog "From". */
  tilePriceLabel: string;
};

const tileVariant = (key: string): Variant => {
  const variant = variantFor(key);
  if (!variant) throw new Error(`Unknown collection tile variant: ${key}`);
  return variant;
};

export const collectionPath = (collection: Collection) => `/collections/${collection.slug}`;

export const COLLECTIONS: readonly Collection[] = [
  {
    slug: "framed-muay-thai-posters",
    title: "Framed Muay Thai Posters",
    h1: "Framed Muay Thai posters",
    intro:
      "Thirteen vintage-inspired fight-magazine covers in a black wood frame, glazed and wired to hang. Each tile opens the A3 Classic framed option; every cover is also available from A4 through 30 × 40″ in both finishes.",
    description:
      "Shop framed vintage-inspired Muay Thai posters: black wood frames, ready to hang, thirteen original fight-magazine cover designs from Ring Cards.",
    tileVariantKey: "a3-classic-framed",
    tilePriceLabel: `A3 framed from ${formatPrice(priceFor("a3", DEFAULT_FINISH, "framed"))}`,
  },
  {
    slug: "muay-thai-gym-wall-art",
    title: "Muay Thai Gym Wall Art",
    h1: "Muay Thai gym wall art",
    intro:
      "Large-format prints for a gym floor or studio: A1 and 30 × 40″ unframed sizes read from across the room. Tiles open the A1 Classic unframed option; add black wood framing on the product page if you want it boxed and ready to hang.",
    description:
      "Large-format Muay Thai gym wall art: vintage-inspired fight poster prints in A1 and 30 × 40″, unframed or framed, for boxing and martial arts spaces.",
    tileVariantKey: "a1-classic-unframed",
    tilePriceLabel: `A1 from ${formatPrice(priceFor("a1", DEFAULT_FINISH, "unframed"))} · 30 × 40″ from ${formatPrice(priceFor("s30x40", DEFAULT_FINISH, "unframed"))}`,
  },
  {
    slug: "muay-thai-gifts",
    title: "Muay Thai Gifts",
    h1: "Muay Thai gifts",
    intro:
      "Smaller sizes for a desk, shelf, or wrapped gift: A4 and A3 unframed prints of the same thirteen covers. Delivered within ten days of ordering; 30-day returns on every print.",
    description:
      "Muay Thai gifts: vintage-inspired fight poster prints in A4 and A3, framed or unframed, with delivery within ten days and 30-day returns.",
    tileVariantKey: "a3-classic-unframed",
    tilePriceLabel: `A4 from ${formatPrice(priceFor("a4", DEFAULT_FINISH, "unframed"))} · A3 from ${formatPrice(priceFor("a3", DEFAULT_FINISH, "unframed"))}`,
  },
];

export function collectionFor(slug: string): Collection | undefined {
  return COLLECTIONS.find(collection => collection.slug === slug);
}

export function collectionTileHref(poster: Poster, collection: Collection): string {
  return variantPath(poster, tileVariant(collection.tileVariantKey));
}

export function collectionItemPrice(poster: Poster, collection: Collection): number {
  return variantPrice(tileVariant(collection.tileVariantKey));
}

/** Every poster appears in every collection; order matches the home catalog. */
export const collectionPosters: readonly Poster[] = POSTERS;