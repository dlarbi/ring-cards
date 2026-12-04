import { migrateSizeId } from "./legacy";
import {
  formatPrice,
  priceFor,
  sizeFor,
  type FinishId,
  type FrameId,
  type SizeId,
} from "./posters";

export type OfferCampaignId = "pdp_stall" | "returning_bag";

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

export function discountCentsFor(campaignId: OfferCampaignId): number {
  return campaignId === "pdp_stall" ? PDP_STALL_DISCOUNT_CENTS : RETURNING_BAG_DISCOUNT_CENTS;
}

/** Whether this line may carry the named campaign (variant rules only). */
export function lineEligibleForCampaign(campaignId: OfferCampaignId, line: OfferLine): boolean {
  if (line.quantity !== 1) return false;
  if (!isPilotVariant(line)) return false;
  if (campaignId === "returning_bag" && line.sizeId !== "s13x19") return false;
  return true;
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
  const discount = discountCentsFor(campaignId) / 100;
  const sizeLabel = sizeFor(sizeId).label;
  const after = offeredPrintTotal(sizeId, "classic", "unframed", discountCentsFor(campaignId));
  const list = priceFor(sizeId, "classic", "unframed");

  if (campaignId === "pdp_stall") {
    return {
      headline: `Still deciding? $${discount.toFixed(0)} off when you add ${sizeLabel} · Classic · Unframed today.`,
      detail: `${formatPrice(after)} delivered in the US with free standard shipping.`,
      cta: `Add with $${discount.toFixed(0)} off`,
    };
  }

  return {
    headline: `$${discount.toFixed(0)} off this print → ${formatPrice(after)} delivered in the US (free shipping).`,
    detail: `Print ${formatPrice(list)}, −$${discount.toFixed(0)} offer, shipping ${formatPrice(0)}.`,
    cta: `Apply $${discount.toFixed(0)} off`,
  };
}
