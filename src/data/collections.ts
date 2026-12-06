import { MAX_QUANTITY, deliveredPrice, unitShipping } from "@/data/checkout";
import { GALLERY_ITEMS } from "@/data/gallery";
import { DELIVERY_MAX_DAYS } from "@/data/policies";
import {
  CATALOG_FRAMES,
  DEFAULT_FINISH,
  FINISHES,
  HERO_POSTERS,
  POSTERS,
  SIZES,
  finishFor,
  formatPrice,
  frameFor,
  posterFor,
  priceFor,
  sizeFor,
  type FinishId,
  type FrameId,
  type Poster,
  type SizeId,
} from "@/data/posters";
import { variantFor, variantPath, variantPrice, type Variant } from "@/data/variants";

export const COLLECTION_SLUGS = [
  "framed-muay-thai-posters",
  "muay-thai-gym-wall-art",
  "muay-thai-gifts",
  "muay-thai-gifts-for-coaches",
  "muay-thai-gifts-by-budget",
  "muay-thai-office-decor",
  "muay-thai-home-gym-posters",
] as const;

export type CollectionSlug = (typeof COLLECTION_SLUGS)[number];

export type CollectionLink = { href: string; label: string };

/** One paragraph: plain text, or text and links in reading order. */
export type CollectionParagraph = string | readonly (string | CollectionLink)[];

export type CollectionSection = {
  heading?: string;
  paragraphs: readonly CollectionParagraph[];
};

export type CollectionPosterPick = {
  id: string;
  reason: string;
};

/** Delivered totals under these USD caps are listed; numbers come from prices and shipping. */
export type CollectionPriceTable = {
  caps: readonly number[];
};

/** Existing gallery photo reused on a collection page (no new image files). */
export type CollectionGalleryShot = {
  galleryId: string;
  /** Caption for this page only; falls back to the gallery caption. */
  caption?: string;
};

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
  /** Subset of covers with a one-line reason each. Omit to show every poster. */
  posterIds?: readonly CollectionPosterPick[];
  /** Parent collection for breadcrumbs and a "see all" link. */
  parentSlug?: CollectionSlug;
  /** When set, render delivered-price rows under each listed cap. */
  priceTable?: CollectionPriceTable;
  /** Extra heading and paragraph blocks below the intro. */
  sections?: readonly CollectionSection[];
  /** Live gallery wall or wrap photos to show on the page. */
  galleryShots?: readonly CollectionGalleryShot[];
  /** When false, omit from the footer Shop links. Defaults to true. */
  inFooter?: boolean;
};

const tileVariant = (key: string): Variant => {
  const variant = variantFor(key);
  if (!variant) throw new Error(`Unknown collection tile variant: ${key}`);
  return variant;
};

export const collectionPath = (collection: Collection) => `/collections/${collection.slug}`;

const GIFTS_SLUG = "muay-thai-gifts" as const;
const COACHES_PATH = "/collections/muay-thai-gifts-for-coaches";
const BUDGET_PATH = "/collections/muay-thai-gifts-by-budget";
const OFFICE_PATH = "/collections/muay-thai-office-decor";
const HOME_GYM_PATH = "/collections/muay-thai-home-gym-posters";

const mid = sizeFor("s13x19");
const a2 = sizeFor("a2");
const midClassicFramed = priceFor("s13x19", DEFAULT_FINISH, "framed");
const a2ClassicFramed = priceFor("a2", DEFAULT_FINISH, "framed");
const a2ClassicUnframed = priceFor("a2", DEFAULT_FINISH, "unframed");
const midClassicUnframed = priceFor("s13x19", DEFAULT_FINISH, "unframed");
const a4ClassicUnframed = priceFor("a4", DEFAULT_FINISH, "unframed");
const midFramedDelivered = deliveredPrice("s13x19", DEFAULT_FINISH, "framed", 1, "US").total;

export const COLLECTIONS: readonly Collection[] = [
  {
    slug: "framed-muay-thai-posters",
    title: "Framed Muay Thai Posters",
    h1: "Framed Muay Thai posters",
    intro:
      "Eighteen vintage-inspired fight-magazine covers in a black wood frame, ready to hang. Each tile opens the 13 × 19″ Classic framed option; every cover is also available from A4 through 30 × 40″ in both finishes.",
    description:
      "Shop framed vintage-inspired Muay Thai posters: black wood frames, ready to hang, eighteen original fight-magazine cover designs from Ring Cards.",
    tileVariantKey: "s13x19-classic-framed",
    tilePriceLabel: `13 × 19″ framed from ${formatPrice(priceFor("s13x19", DEFAULT_FINISH, "framed"))}`,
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
    sections: [
      {
        heading: "Home gym walls",
        paragraphs: [
          [
            "Training at home? Eight covers whose copy already names a home gym, bag-work wall, or training corner are on ",
            { href: HOME_GYM_PATH, label: "Muay Thai home gym posters" },
            ", with the live wall photos from the gallery. This page keeps A1 and 30 × 40″ for all eighteen covers.",
          ],
        ],
      },
    ],
  },
  {
    slug: GIFTS_SLUG,
    title: "Muay Thai Gifts",
    h1: "Muay Thai gifts",
    intro: `Smaller sizes for a desk or shelf, or to give as a gift: A4 and 13 × 19″ unframed prints of the same eighteen covers. Delivered within ${DELIVERY_MAX_DAYS} days of ordering; 30-day returns on every print.`,
    description: `Muay Thai gifts: vintage-inspired fight poster prints in A4 and 13 × 19″, framed or unframed, with delivery within ${DELIVERY_MAX_DAYS} days and 30-day returns.`,
    tileVariantKey: "s13x19-classic-unframed",
    tilePriceLabel: `A4 from ${formatPrice(priceFor("a4", DEFAULT_FINISH, "unframed"))} · 13 × 19″ from ${formatPrice(priceFor("s13x19", DEFAULT_FINISH, "unframed"))}`,
    sections: [
      {
        paragraphs: [
          [
            "For a coach or trainer, see ",
            { href: COACHES_PATH, label: "Muay Thai gifts for coaches" },
            ". For print price, shipping, and total under $50 or $100, see ",
            { href: BUDGET_PATH, label: "Muay Thai gifts by budget" },
            ". Desk and office walls are under ",
            { href: OFFICE_PATH, label: "Muay Thai office decor" },
            ".",
          ],
        ],
      },
    ],
  },
  {
    slug: "muay-thai-gifts-for-coaches",
    title: "Muay Thai Gifts for Coaches",
    h1: "Muay Thai gifts for coaches",
    intro: `Four covers that show a camp, a trainer, or a trophy. Tiles open the 13 × 19″ Classic framed option at ${formatPrice(midClassicFramed)}, ready to hang. For a gym office wall, A2 Classic framed is ${formatPrice(a2ClassicFramed)}. One framed 13 × 19″ delivered in the US totals ${formatPrice(midFramedDelivered)}.`,
    description:
      "Muay Thai gifts for coaches: four vintage-inspired fight-magazine covers with camp, trainer, and trophy scenes, framed 13 × 19″ prints from Ring Cards.",
    tileVariantKey: "s13x19-classic-framed",
    tilePriceLabel: `13 × 19″ framed ${formatPrice(midClassicFramed)}`,
    posterIds: [
      {
        id: "champ-muay-162",
        reason: "A gym crew around a trainer, with a belted champion below.",
      },
      {
        id: "yod-muay-186",
        reason: "A camp crew outside a wooden gym, with ring action above.",
      },
      {
        id: "muay-thai-28",
        reason: "A fighter at an open-air camp beside a heavy bag.",
      },
      {
        id: "phap-muay-32",
        reason: "Two champions beside a gold trophy between the ropes.",
      },
    ],
    parentSlug: GIFTS_SLUG,
    inFooter: false,
    sections: [
      {
        heading: "What to know before you order",
        paragraphs: [
          `Names and messages are not printed on the artwork. Order at least ${DELIVERY_MAX_DAYS} days ahead so the print can arrive in time; every order arrives within ${DELIVERY_MAX_DAYS} days of ordering.`,
          `One order can hold up to ${MAX_QUANTITY} of the same print. We ship to the United States and Canada only.`,
          [
            "Packaging photos are in the ",
            { href: "/gallery", label: "gallery" },
            ". Returns are on the ",
            { href: "/returns", label: "Returns & Refunds" },
            " page.",
          ],
        ],
      },
      {
        heading: "Coach retirement gifts",
        paragraphs: [
          [
            "A framed print of a camp or trophy cover suits a retirement wall or desk. Start with the four covers above, or browse every size in the ",
            { href: `/collections/${GIFTS_SLUG}`, label: "Muay Thai gifts" },
            " collection.",
          ],
        ],
      },
      {
        heading: "Gym opening gifts",
        paragraphs: [
          [
            "For a new gym wall, pair a framed coach cover with the larger sizes in the ",
            { href: "/collections/muay-thai-gym-wall-art", label: "gym wall art" },
            " collection. Owners ordering several prints can use the ",
            { href: "/gym-owners", label: "gym owners" },
            " page.",
          ],
          [
            "To compare what each size costs with shipping, see ",
            { href: BUDGET_PATH, label: "Muay Thai gifts by budget" },
            ".",
          ],
        ],
      },
    ],
  },
  {
    slug: "muay-thai-gifts-by-budget",
    title: "Muay Thai Gifts Under $50 and Under $100",
    h1: "Muay Thai gifts under $50 and under $100",
    intro: `Print price, shipping, and total for one print in the United States. A4 unframed includes free standard US shipping; other sizes add shipping at checkout. Tiles open 13 × 19″ Classic unframed at ${formatPrice(midClassicUnframed)}; A4 Classic unframed starts at ${formatPrice(a4ClassicUnframed)}.`,
    description:
      "Muay Thai gifts under $50 and under $100: print price, shipping, and delivered total for every Ring Cards size and finish that stays under each budget.",
    tileVariantKey: "s13x19-classic-unframed",
    tilePriceLabel: `13 × 19″ unframed ${formatPrice(midClassicUnframed)}`,
    parentSlug: GIFTS_SLUG,
    priceTable: { caps: [50, 100] },
    inFooter: false,
    sections: [
      {
        heading: "Why shipping changes the list",
        paragraphs: [
          "An A2 Premium Matte unframed print looks like an under-$50 gift on the print price alone. Once shipping is added, the delivered total sits in the under-$100 group instead. The tables use United States delivered totals, the same math checkout charges for a US address.",
        ],
      },
      {
        heading: "More ways to shop",
        paragraphs: [
          [
            "The five tiles are the covers on the home page. For all eighteen, open the ",
            { href: `/collections/${GIFTS_SLUG}`, label: "Muay Thai gifts" },
            " collection. Framed options are in ",
            { href: "/collections/framed-muay-thai-posters", label: "framed Muay Thai posters" },
            ". Covers that suit a coach are on ",
            { href: COACHES_PATH, label: "gifts for coaches" },
            ".",
          ],
          [
            "Size advice is in the journal article on ",
            { href: "/journal/choosing-poster-size-for-your-wall", label: "choosing a poster size" },
            ". Frame versus tube shipping is covered in ",
            { href: "/journal/framed-or-unframed-muay-thai-posters", label: "framed or unframed" },
            ". Returns are on the ",
            { href: "/returns", label: "Returns & Refunds" },
            " page.",
          ],
        ],
      },
    ],
  },
  {
    slug: "muay-thai-office-decor",
    title: "Muay Thai Office Decor",
    h1: "Muay Thai office decor",
    intro: `Four covers whose product copy already names a desk, home office, or reception desk. Tiles open the 13 × 19″ Classic framed option (${mid.metric}, ${mid.imperial}) at ${formatPrice(midClassicFramed)}, ready to hang. For a wider office wall, switch to A2 framed (${a2.metric}, ${a2.imperial}) at ${formatPrice(a2ClassicFramed)} on the product page.`,
    description:
      "Muay Thai office decor: four framed vintage-inspired fight poster prints for a desk, home office, or reception wall, from Ring Cards.",
    tileVariantKey: "s13x19-classic-framed",
    tilePriceLabel: `13 × 19″ framed ${formatPrice(midClassicFramed)}`,
    parentSlug: "framed-muay-thai-posters",
    inFooter: false,
    posterIds: [
      {
        id: "boxing-1974",
        reason: "Product copy names a home office among the rooms it suits.",
      },
      {
        id: "fighter-195",
        reason: "Product copy pairs it with a sofa wall or a reception desk.",
      },
      {
        id: "champion-green",
        reason: "The single-fighter layout is written for a narrow wall beside a desk.",
      },
      {
        id: "muay-thai-28",
        reason: "Product copy places it in a desk nook or locker-room wall.",
      },
    ],
    sections: [
      {
        heading: "Desk and office wall sizes",
        paragraphs: [
          `13 × 19″ is ${mid.metric} (${mid.imperial}). Framed at ${formatPrice(midClassicFramed)}, it fits above a desk or on a short office wall where you stand close to the print. A2 is ${a2.metric} (${a2.imperial}). Framed at ${formatPrice(a2ClassicFramed)}, it suits a wider wall when the headline needs to carry from the doorway.`,
          [
            "More on picking a size is in ",
            {
              href: "/journal/choosing-poster-size-for-your-wall",
              label: "choosing a poster size for your wall or gym",
            },
            ". Framed versus rolled shipping is covered in ",
            {
              href: "/journal/framed-or-unframed-muay-thai-posters",
              label: "framed or unframed",
            },
            ".",
          ],
          [
            "Every cover is also in the ",
            { href: "/collections/framed-muay-thai-posters", label: "framed posters" },
            " collection. Room photos of framed prints are in the ",
            { href: "/gallery", label: "gallery" },
            "; none of those photos are office shots.",
          ],
        ],
      },
      {
        heading: "Shipping and returns",
        paragraphs: [
          [
            `We ship to the United States and Canada. Orders arrive within ${DELIVERY_MAX_DAYS} days of ordering. The 30-day return policy is on the `,
            { href: "/returns", label: "Returns & Refunds" },
            " page.",
          ],
        ],
      },
    ],
  },
  {
    slug: "muay-thai-home-gym-posters",
    title: "Muay Thai Home Gym Posters",
    h1: "Muay Thai home gym posters",
    intro: `Eight covers whose product copy already names a home gym, training corner, bag-work wall, or heavy bag. Tiles open the A2 Classic unframed option (${a2.metric}, ${a2.imperial}) at ${formatPrice(a2ClassicUnframed)}. The gym wall art collection keeps A1 and 30 × 40″ for all eighteen covers.`,
    description:
      "Muay Thai home gym posters: eight vintage-inspired fight-magazine covers for a training corner or bag-work wall, with real framed wall photos from Ring Cards.",
    tileVariantKey: "a2-classic-unframed",
    tilePriceLabel: `A2 from ${formatPrice(a2ClassicUnframed)}`,
    parentSlug: "muay-thai-gym-wall-art",
    inFooter: false,
    posterIds: [
      {
        id: "kickline-91",
        reason: "Product copy places the high kick on a home gym or studio wall beside the heavy bag.",
      },
      {
        id: "six-four-1993",
        reason: "Product copy places the stacked portraits above a bag-work area.",
      },
      {
        id: "boxing-1974",
        reason: "Product copy lists a training corner among the rooms it suits.",
      },
      {
        id: "dual-fighters",
        reason: "Product copy names a home gym accent wall.",
      },
      {
        id: "champ-muay-162",
        reason: "Product copy suits a home gym corner or hallway.",
      },
      {
        id: "yod-muay-186",
        reason: "Product copy calls out a studio or bag-work wall.",
      },
      {
        id: "champ-23",
        reason: "Product copy places it above a heavy bag or sofa wall.",
      },
      {
        id: "ring-shot-94",
        reason: "Product copy places the high kick on a home gym or studio wall beside the heavy bag.",
      },
    ],
    galleryShots: [
      {
        galleryId: "boxing-1974-wall",
        caption: "Framed Rungrit vs Thongnoi on a wood-paneled wall, beside boxing gloves.",
      },
      {
        galleryId: "six-four-1993-wall",
        caption: "Framed Six Champions, Four Legends on a wood-paneled wall, beside a hanging bag.",
      },
    ],
    sections: [
      {
        heading: "Size for a training corner",
        paragraphs: [
          [
            `A2 at ${formatPrice(a2ClassicUnframed)} unframed is the opening size here. Add the black wood frame or step up to A1 or 30 × 40″ on the product page. Full size steps are in `,
            {
              href: "/journal/choosing-poster-size-for-your-wall",
              label: "choosing a poster size for your wall or gym",
            },
            ".",
          ],
          [
            "Commercial gyms ordering more than ten of the same print should use the ",
            { href: "/gym-owners", label: "gym owners" },
            " page. More wall and packaging photos are in the ",
            { href: "/gallery", label: "gallery" },
            ".",
          ],
        ],
      },
      {
        heading: "Shipping and returns",
        paragraphs: [
          [
            `We ship to the United States and Canada. Orders arrive within ${DELIVERY_MAX_DAYS} days of ordering. The 30-day return policy is on the `,
            { href: "/returns", label: "Returns & Refunds" },
            " page.",
          ],
        ],
      },
    ],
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

export function collectionPosterReason(collection: Collection, posterId: string): string | undefined {
  return collection.posterIds?.find(pick => pick.id === posterId)?.reason;
}

/** Posters shown as tiles: a declared subset, the home splash on budget pages, or the full catalog. */
export function collectionPosters(collection: Collection): readonly Poster[] {
  if (collection.posterIds?.length) {
    return collection.posterIds.map(pick => {
      const poster = posterFor(pick.id);
      if (!poster) throw new Error(`Unknown poster id in collection ${collection.slug}: ${pick.id}`);
      return poster;
    });
  }
  if (collection.priceTable) {
    return HERO_POSTERS.slice(0, 5);
  }
  return POSTERS;
}

export type BudgetOption = {
  id: string;
  sizeId: SizeId;
  finishId: FinishId;
  frameId: FrameId;
  label: string;
  print: number;
  shipping: number;
  total: number;
};

function optionLabel(sizeId: SizeId, finishId: FinishId, frameId: FrameId): string {
  return `${sizeFor(sizeId).label} ${finishFor(finishId).label}, ${frameFor(frameId).label.toLowerCase()}`;
}

/** Every size/finish/frame row with print, shipping, and delivered total, cheapest first. */
export function budgetOptions(): readonly BudgetOption[] {
  const rows: BudgetOption[] = [];
  for (const size of SIZES) {
    for (const finish of FINISHES) {
      for (const frame of CATALOG_FRAMES) {
        const { print, shipping, total } = deliveredPrice(size.id, finish.id, frame.id, 1, "US");
        rows.push({
          id: `${size.id}-${finish.id}-${frame.id}`,
          sizeId: size.id,
          finishId: finish.id,
          frameId: frame.id,
          label: optionLabel(size.id, finish.id, frame.id),
          print,
          shipping,
          total,
        });
      }
    }
  }
  return rows.sort((a, b) => a.total - b.total || a.print - b.print || a.label.localeCompare(b.label));
}

/** Rows whose delivered total is under the given USD cap. */
export function budgetOptionsUnder(cap: number): readonly BudgetOption[] {
  return budgetOptions().filter(option => option.total < cap);
}

export type SizeComparisonRow = {
  id: SizeId;
  label: string;
  metric: string;
  imperial: string;
  unframedFrom: number;
  framedFrom: number;
  shipping: number;
};

/** Size, dimensions, lowest unframed and framed prices, and shipping — from catalog data. */
export function sizeComparisonRows(): readonly SizeComparisonRow[] {
  return SIZES.map(size => ({
    id: size.id,
    label: size.label,
    metric: size.metric,
    imperial: size.imperial,
    unframedFrom: Math.min(...FINISHES.map(finish => priceFor(size.id, finish.id, "unframed"))),
    framedFrom: Math.min(...FINISHES.map(finish => priceFor(size.id, finish.id, "framed"))),
    shipping: unitShipping(size.id, "unframed", "US"),
  }));
}

function assertCollections() {
  const slugs = new Set<string>();
  for (const collection of COLLECTIONS) {
    if (slugs.has(collection.slug)) throw new Error(`Duplicate collection slug: ${collection.slug}`);
    slugs.add(collection.slug);

    if (collection.parentSlug) {
      const parent = COLLECTIONS.find(entry => entry.slug === collection.parentSlug);
      if (!parent) throw new Error(`Unknown parentSlug on ${collection.slug}: ${collection.parentSlug}`);
    }

    if (collection.posterIds) {
      if (collection.posterIds.length < 4) {
        throw new Error(`Collection ${collection.slug} needs at least four posterIds`);
      }
      for (const pick of collection.posterIds) {
        if (!posterFor(pick.id)) throw new Error(`Unknown poster id in collection ${collection.slug}: ${pick.id}`);
        if (!pick.reason.trim()) throw new Error(`Empty poster reason in collection ${collection.slug}: ${pick.id}`);
      }
    }

    if (collection.priceTable) {
      for (const cap of collection.priceTable.caps) {
        const rows = budgetOptionsUnder(cap);
        if (rows.length === 0) {
          throw new Error(`Collection ${collection.slug} price table cap $${cap} has no options`);
        }
      }
    }

    if (collection.galleryShots) {
      for (const shot of collection.galleryShots) {
        if (!GALLERY_ITEMS.some(item => item.id === shot.galleryId)) {
          throw new Error(`Unknown gallery id ${shot.galleryId} on collection ${collection.slug}`);
        }
      }
    }

    // Touch tile variant and tile list so a bad key fails the build.
    tileVariant(collection.tileVariantKey);
    collectionPosters(collection);
  }

}

assertCollections();
