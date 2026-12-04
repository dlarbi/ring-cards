import type { FinishId, FrameId, SizeId } from "./posters";

/** Retired ISO A3 size id. Bags and old variant URLs still carry it. */
export const LEGACY_A3_SIZE_ID = "a3" as const;

/** Sellable replacement for every retired A3 variant. */
export const A3_REPLACEMENT_SIZE_ID: SizeId = "s13x19";

const FINISH_IDS: readonly FinishId[] = ["classic", "premium"];
const FRAME_IDS: readonly FrameId[] = ["unframed", "framed"];

/** Map a stored or URL size id onto the live catalog (A3 → 13 × 19). */
export function migrateSizeId(sizeId: string): SizeId | undefined {
  if (sizeId === LEGACY_A3_SIZE_ID) return A3_REPLACEMENT_SIZE_ID;
  if (sizeId === "a4" || sizeId === "s13x19" || sizeId === "a2" || sizeId === "a1" || sizeId === "s30x40") {
    return sizeId;
  }
  return undefined;
}

/**
 * Rewrite a legacy `a3-…` variant key to the live `s13x19-…` key.
 * Returns undefined when the key is not a retired A3 variant.
 */
export function migrateLegacyVariantKey(key: string): string | undefined {
  const match = /^a3-(classic|premium)-(unframed|framed)$/.exec(key);
  if (!match) return undefined;
  const finish = match[1] as FinishId;
  const frame = match[2] as FrameId;
  if (!FINISH_IDS.includes(finish) || !FRAME_IDS.includes(frame)) return undefined;
  return `${A3_REPLACEMENT_SIZE_ID}-${finish}-${frame}`;
}
