import {
  CATALOG_FRAMES,
  FINISHES,
  SIZES,
  finishFor,
  frameFor,
  posterPath,
  priceFor,
  sizeFor,
  type FinishId,
  type FrameId,
  type Poster,
  type SizeId,
} from "./posters";

/** One sellable combination of size, finish and framing. The same list applies to every poster. */
export type Variant = {
  /** URL segment and SKU suffix, e.g. `a2-premium-framed`. */
  key: string;
  sizeId: SizeId;
  finishId: FinishId;
  frameId: FrameId;
};

/** Catalog PDP / feed variants only (excludes promo wall-mount bundle). */
export const VARIANTS: readonly Variant[] = SIZES.flatMap(size =>
  FINISHES.flatMap(finish =>
    CATALOG_FRAMES.map(frame => ({
      key: `${size.id}-${finish.id}-${frame.id}`,
      sizeId: size.id,
      finishId: finish.id,
      frameId: frame.id,
    })),
  ),
);

export function variantFor(key: string): Variant | undefined {
  return VARIANTS.find(variant => variant.key === key);
}

/** Landing page that opens the poster with this variant already selected. */
export const variantPath = (poster: Poster, variant: Variant) => `${posterPath(poster)}/${variant.key}`;

export const variantSku = (poster: Poster, variant: Variant) => `${poster.id}-${variant.key}`;

export const variantPrice = (variant: Variant) => priceFor(variant.sizeId, variant.finishId, variant.frameId);

/** "A2 · Premium Matte · Framed", the same wording the product page shows beside the price. */
export const variantLabel = (variant: Variant) =>
  `${sizeFor(variant.sizeId).label} · ${finishFor(variant.finishId).label} · ${frameFor(variant.frameId).label}`;

/** Size as feeds and structured data state it, e.g. "A2 (42 × 59.4 cm)". */
export function variantSize(variant: Variant): string {
  const size = sizeFor(variant.sizeId);
  return `${size.label} (${size.metric})`;
}

/**
 * Finish and framing together, e.g. "Premium Matte, Framed". Shopping channels tell the
 * variants of one product apart by size and material, so the pair must be unique per variant.
 */
export const variantMaterial = (variant: Variant) =>
  `${finishFor(variant.finishId).label}, ${frameFor(variant.frameId).label}`;
