import {
  collectionBagFingerprint,
  collectionPickCount,
  landerFor,
  type LanderSlug,
} from "./landers";
import { migrateSizeId } from "./legacy";
import {
  formatPrice,
  posterFor,
  priceFor,
  sizeFor,
  type FinishId,
  type FrameId,
  type SizeId,
} from "./posters";

export type OfferCampaignId = "pdp_stall" | "returning_bag" | "lander_collection";

export const PDP_STALL_DISCOUNT_CENTS = 200;
export const RETURNING_BAG_DISCOUNT_CENTS = 300;
export const OFFER_QUOTE_TTL_MS = 24 * 60 * 60 * 1000;
export const OFFER_IMPRESSION_COOLDOWN_MS = 14 * 24 * 60 * 60 * 1000;
export const OFFER_REDEMPTION_COOLDOWN_MS = 30 * 24 * 60 * 60 * 1000;

/** Kill switch: when true, no new quotes are issued (existing claims still validate until expiry). */
export const OFFERS_DISABLED = process.env.RING_CARDS_OFFERS_DISABLED === "1";

const PILOT_SIZES: readonly SizeId[] = ["a4", "s13x19"];

export type OfferClaim = {
  campaignId: OfferCampaignId;
  discountCents: number;
  lineFingerprint: string;
  posterId: string;
  sizeId: SizeId;
  finishId: FinishId;
  frameId: FrameId;
  expiresAt: number;
  /** HMAC over the claim fields so checkout can trust the quote. */
  token: string;
  /** Collection lander: every required poster id (qty 1 each). */
  posterIds?: string[];
  /** Lander slug for attribution when campaign is lander_collection. */
  landerSlug?: LanderSlug;
};

export type OfferLine = {
  posterId: string;
  sizeId: SizeId;
  finishId: FinishId;
  frameId: FrameId;
  quantity: number;
};

export function offerLineFingerprint(line: Pick<OfferLine, "posterId" | "sizeId" | "finishId" | "frameId">): string {
  return `${line.posterId}|${line.sizeId}|${line.finishId}|${line.frameId}`;
}

export function normalizeOfferLine(line: OfferLine): OfferLine {
  const sizeId = migrateSizeId(line.sizeId) ?? line.sizeId;
  return { ...line, sizeId };
}

function isPilotVariant(line: Pick<OfferLine, "sizeId" | "finishId" | "frameId">): boolean {
  return line.finishId === "classic" && line.frameId === "unframed" && PILOT_SIZES.includes(line.sizeId);
}

export function discountCentsFor(campaignId: OfferCampaignId, landerSlug?: LanderSlug): number {
  if (campaignId === "pdp_stall") return PDP_STALL_DISCOUNT_CENTS;
  if (campaignId === "returning_bag") return RETURNING_BAG_DISCOUNT_CENTS;
  if (campaignId === "lander_collection" && landerSlug) {
    return landerFor(landerSlug)?.discountCents ?? 0;
  }
  return 0;
}

/** Whether this line may carry the named campaign (variant rules only). */
export function lineEligibleForCampaign(campaignId: OfferCampaignId, line: OfferLine): boolean {
  if (campaignId === "lander_collection") return false;
  if (line.quantity !== 1) return false;
  if (!isPilotVariant(line)) return false;
  if (campaignId === "returning_bag" && line.sizeId !== "s13x19") return false;
  return true;
}

/**
 * Whether selected poster ids are a valid collection pick for a lander
 * (exact pick count, unique, each in the lander's sellable catalog).
 */
export function normalizeCollectionPosterIds(
  landerSlug: LanderSlug,
  posterIds: readonly string[] | undefined,
): string[] | null {
  const lander = landerFor(landerSlug);
  if (!lander || lander.kind !== "collection") return null;
  const pickCount = collectionPickCount(lander);
  if (!posterIds || pickCount <= 0 || posterIds.length !== pickCount) return null;
  const catalog = new Set(lander.posterIds);
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const id of posterIds) {
    if (typeof id !== "string" || !catalog.has(id) || !posterFor(id) || seen.has(id)) return null;
    seen.add(id);
    unique.push(id);
  }
  if (unique.length !== pickCount) return null;
  return unique;
}

/** Whether a bag matches a collection pick (exact posters, qty 1 each, fixed variant). */
export function bagMatchesCollectionLander(
  lines: readonly OfferLine[],
  landerSlug: LanderSlug,
  selectedPosterIds: readonly string[],
): boolean {
  const lander = landerFor(landerSlug);
  if (!lander || lander.kind !== "collection") return false;
  const neededIds = normalizeCollectionPosterIds(landerSlug, selectedPosterIds);
  if (!neededIds) return false;
  if (lines.length !== neededIds.length) return false;
  const needed = new Set(neededIds);
  for (const line of lines) {
    if (!needed.has(line.posterId)) return false;
    if (line.sizeId !== lander.sizeId || line.finishId !== lander.finishId || line.frameId !== lander.frameId) {
      return false;
    }
    if (line.quantity !== 1) return false;
    needed.delete(line.posterId);
  }
  return needed.size === 0;
}

export function collectionClaimFingerprint(
  landerSlug: LanderSlug,
  selectedPosterIds: readonly string[],
): string | null {
  const lander = landerFor(landerSlug);
  if (!lander || lander.kind !== "collection") return null;
  const posterIds = normalizeCollectionPosterIds(landerSlug, selectedPosterIds);
  if (!posterIds) return null;
  return collectionBagFingerprint(posterIds, lander.sizeId, lander.finishId, lander.frameId);
}

/** US list print minus merchandise discount (shipping applied by priceOrder). */
export function offeredPrintTotal(
  sizeId: SizeId,
  finishId: FinishId,
  frameId: FrameId,
  discountCents: number,
): number {
  return Math.max(0, priceFor(sizeId, finishId, frameId) - discountCents / 100);
}

/** Short PDP / bag copy for a live offer (US delivered = print after discount on pilot sizes). */
export function offerCopy(campaignId: OfferCampaignId, sizeId: SizeId): { headline: string; detail: string; cta: string } {
  if (campaignId === "lander_collection") {
    const lander = landerFor("three-classic");
    return {
      headline: lander?.headline ?? "Collection offer",
      detail: lander?.shippingBlurb ?? "",
      cta: lander?.cta ?? "Add the set",
    };
  }

  const discount = discountCentsFor(campaignId) / 100;
  const sizeLabel = sizeFor(sizeId).label;
  const after = offeredPrintTotal(sizeId, "classic", "unframed", discountCentsFor(campaignId));
  const list = priceFor(sizeId, "classic", "unframed");

  const freeShip = sizeId === "a4";
  const shipDetail = freeShip
    ? `${formatPrice(after)} delivered in the US with free standard shipping.`
    : `${formatPrice(after)} print price; shipping added at checkout.`;

  if (campaignId === "pdp_stall") {
    return {
      headline: `Still deciding? $${discount.toFixed(0)} off when you add ${sizeLabel} · Classic · Unframed today.`,
      detail: shipDetail,
      cta: `Add with $${discount.toFixed(0)} off`,
    };
  }

  return {
    headline: freeShip
      ? `$${discount.toFixed(0)} off this print → ${formatPrice(after)} delivered in the US (free shipping).`
      : `$${discount.toFixed(0)} off this print → ${formatPrice(after)} print price, plus shipping.`,
    detail: freeShip
      ? `Print ${formatPrice(list)}, −$${discount.toFixed(0)} offer, shipping ${formatPrice(0)}.`
      : `Print ${formatPrice(list)}, −$${discount.toFixed(0)} offer; shipping added at checkout.`,
    cta: `Apply $${discount.toFixed(0)} off`,
  };
}
