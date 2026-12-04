import { createHmac, timingSafeEqual } from "node:crypto";
import type { BagLine, CountryCode } from "./checkout";
import {
  OFFERS_DISABLED,
  OFFER_QUOTE_TTL_MS,
  discountCentsFor,
  lineEligibleForCampaign,
  normalizeOfferLine,
  offerLineFingerprint,
  type OfferCampaignId,
  type OfferClaim,
  type OfferLine,
} from "./offers";

function offerSecret(): string {
  return process.env.STRIPE_SECRET_KEY || process.env.RING_CARDS_OFFER_SECRET || "ring-cards-offer-dev";
}

function unsignedPayload(claim: Omit<OfferClaim, "token">): string {
  return [
    claim.campaignId,
    claim.discountCents,
    claim.lineFingerprint,
    claim.posterId,
    claim.sizeId,
    claim.finishId,
    claim.frameId,
    claim.expiresAt,
  ].join("|");
}

export function signOfferClaim(claim: Omit<OfferClaim, "token">): OfferClaim {
  const token = createHmac("sha256", offerSecret()).update(unsignedPayload(claim)).digest("hex");
  return { ...claim, token };
}

function tokensMatch(a: string, b: string): boolean {
  try {
    const left = Buffer.from(a, "utf8");
    const right = Buffer.from(b, "utf8");
    return left.length === right.length && timingSafeEqual(left, right);
  } catch {
    return false;
  }
}

export type QuoteRequest = {
  campaignId: OfferCampaignId;
  line: OfferLine;
};

export type QuoteResult =
  | { ok: true; claim: OfferClaim }
  | { ok: false; message: string; blockedReason: string };

/** Issue a signed merchandise quote. Frequency/dismiss state is client-gated; checkout re-checks the claim. */
export function issueOfferQuote(request: QuoteRequest): QuoteResult {
  if (OFFERS_DISABLED) return { ok: false, message: "Offers are paused.", blockedReason: "disabled" };

  const line = normalizeOfferLine(request.line);
  if (!lineEligibleForCampaign(request.campaignId, line)) {
    return { ok: false, message: "That print is not eligible for this offer.", blockedReason: "variant" };
  }

  const discountCents = discountCentsFor(request.campaignId);
  const claim = signOfferClaim({
    campaignId: request.campaignId,
    discountCents,
    lineFingerprint: offerLineFingerprint(line),
    posterId: line.posterId,
    sizeId: line.sizeId,
    finishId: line.finishId,
    frameId: line.frameId,
    expiresAt: Date.now() + OFFER_QUOTE_TTL_MS,
  });
  return { ok: true, claim };
}

export type VerifyResult =
  | { ok: true; claim: OfferClaim }
  | { ok: false; message: string };

/**
 * Validate a client-supplied claim against the bag and destination.
 * PDP and returning-bag offers require a US address and must not stack.
 */
export function verifyOfferClaim(
  raw: OfferClaim,
  lines: readonly BagLine[],
  country: CountryCode,
): VerifyResult {
  if (!raw || typeof raw !== "object") return { ok: false, message: "The offer is invalid." };
  if (raw.campaignId !== "pdp_stall" && raw.campaignId !== "returning_bag") {
    return { ok: false, message: "The offer is invalid." };
  }
  if (raw.discountCents !== discountCentsFor(raw.campaignId)) {
    return { ok: false, message: "The offer amount does not match." };
  }
  if (typeof raw.expiresAt !== "number" || raw.expiresAt < Date.now()) {
    return { ok: false, message: "The offer has expired." };
  }
  if (country !== "US") {
    return { ok: false, message: "This offer is for United States addresses." };
  }

  const expected = signOfferClaim({
    campaignId: raw.campaignId,
    discountCents: raw.discountCents,
    lineFingerprint: raw.lineFingerprint,
    posterId: raw.posterId,
    sizeId: raw.sizeId,
    finishId: raw.finishId,
    frameId: raw.frameId,
    expiresAt: raw.expiresAt,
  });
  if (!tokensMatch(expected.token, String(raw.token ?? ""))) {
    return { ok: false, message: "The offer could not be verified." };
  }

  const match = lines
    .map(line => normalizeOfferLine(line))
    .find(line => offerLineFingerprint(line) === raw.lineFingerprint);
  if (!match) return { ok: false, message: "The offer no longer matches the bag." };
  if (!lineEligibleForCampaign(raw.campaignId, match)) {
    return { ok: false, message: "The offer no longer matches the bag." };
  }
  if (match.posterId !== raw.posterId || match.sizeId !== raw.sizeId) {
    return { ok: false, message: "The offer no longer matches the bag." };
  }

  return { ok: true, claim: expected };
}
