"use client";

import type { OfferCampaignId, OfferClaim } from "@/data/offers";
import {
  OFFER_IMPRESSION_COOLDOWN_MS,
  OFFER_REDEMPTION_COOLDOWN_MS,
  offerLineFingerprint,
} from "@/data/offers";
import type { BagLine } from "@/data/checkout";

const STATE_KEY = "ring-cards.offer-state.v1";
const CLAIM_KEY = "ring-cards.offer-claim.v1";
const BAG_LEAVE_KEY = "ring-cards.bag-leave.v1";

type OfferState = {
  /** posterId → dismiss timestamp for PDP card */
  dismissals: Record<string, number>;
  /** Last redemption across campaigns */
  lastRedemptionAt?: number;
  lastRedemptionCampaign?: OfferCampaignId;
};

type BagLeaveSnapshot = {
  fingerprint: string;
  posterId: string;
  sizeId: string;
  finishId: string;
  frameId: string;
  quantity: number;
  leftAt: number;
  beganCheckout: boolean;
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private browsing may refuse storage.
  }
}

function readState(): OfferState {
  return readJson<OfferState>(STATE_KEY, { dismissals: {} });
}

function writeState(state: OfferState) {
  writeJson(STATE_KEY, state);
}

export function readActiveOfferClaim(): OfferClaim | null {
  const claim = readJson<OfferClaim | null>(CLAIM_KEY, null);
  if (!claim || typeof claim.expiresAt !== "number" || claim.expiresAt < Date.now()) {
    clearActiveOfferClaim();
    return null;
  }
  return claim;
}

export function saveActiveOfferClaim(claim: OfferClaim) {
  writeJson(CLAIM_KEY, claim);
}

export function clearActiveOfferClaim() {
  try {
    window.localStorage.removeItem(CLAIM_KEY);
  } catch {
    // ignore
  }
}

export function dismissPdpOffer(posterId: string) {
  const state = readState();
  state.dismissals[posterId] = Date.now();
  writeState(state);
}

export function wasPdpOfferDismissed(posterId: string): boolean {
  const at = readState().dismissals[posterId];
  return typeof at === "number" && Date.now() - at < OFFER_IMPRESSION_COOLDOWN_MS;
}

export function hasRecentRedemption(): boolean {
  const at = readState().lastRedemptionAt;
  return typeof at === "number" && Date.now() - at < OFFER_REDEMPTION_COOLDOWN_MS;
}

export function markOfferRedeemed(campaignId: OfferCampaignId) {
  const state = readState();
  state.lastRedemptionAt = Date.now();
  state.lastRedemptionCampaign = campaignId;
  writeState(state);
  clearActiveOfferClaim();
}

export function canShowPdpOffer(posterId: string): boolean {
  if (hasRecentRedemption()) return false;
  if (wasPdpOfferDismissed(posterId)) return false;
  const claim = readActiveOfferClaim();
  if (claim?.campaignId === "returning_bag") return false;
  return true;
}

export async function requestOfferQuote(
  campaignId: OfferCampaignId,
  line: BagLine,
): Promise<OfferClaim | null> {
  const response = await fetch("/api/offers/quote", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ campaignId, line }),
  });
  const result = (await response.json()) as { status: string; claim?: OfferClaim };
  if (result.status !== "ready" || !result.claim) return null;
  saveActiveOfferClaim(result.claim);
  return result.claim;
}

/** Signed quote for a collection lander (multi-line bag, fixed merchandise total). */
export async function requestCollectionLanderQuote(
  landerSlug: string,
  posterIds: readonly string[],
): Promise<OfferClaim | null> {
  const response = await fetch("/api/offers/quote", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ campaignId: "lander_collection", landerSlug, posterIds }),
  });
  const result = (await response.json()) as { status: string; claim?: OfferClaim };
  if (result.status !== "ready" || !result.claim) return null;
  saveActiveOfferClaim(result.claim);
  return result.claim;
}

/** Remember a one-line Classic unframed 13 × 19 bag when the sheet closes without checkout. */
export function noteBagLeave(lines: readonly BagLine[], beganCheckout: boolean) {
  if (beganCheckout || lines.length !== 1) {
    try {
      window.localStorage.removeItem(BAG_LEAVE_KEY);
    } catch {
      // ignore
    }
    return;
  }
  const line = lines[0];
  if (line.sizeId !== "s13x19" || line.finishId !== "classic" || line.frameId !== "unframed" || line.quantity !== 1) {
    try {
      window.localStorage.removeItem(BAG_LEAVE_KEY);
    } catch {
      // ignore
    }
    return;
  }
  const snapshot: BagLeaveSnapshot = {
    fingerprint: offerLineFingerprint(line),
    posterId: line.posterId,
    sizeId: line.sizeId,
    finishId: line.finishId,
    frameId: line.frameId,
    quantity: line.quantity,
    leftAt: Date.now(),
    beganCheckout: false,
  };
  writeJson(BAG_LEAVE_KEY, snapshot);
}

export function markBeganCheckout() {
  const snapshot = readJson<BagLeaveSnapshot | null>(BAG_LEAVE_KEY, null);
  if (!snapshot) return;
  writeJson(BAG_LEAVE_KEY, { ...snapshot, beganCheckout: true });
}

/** Returning-bag window: 24h–7d after leaving the same unchanged one-line bag. */
export function returningBagEligible(lines: readonly BagLine[]): boolean {
  if (hasRecentRedemption()) return false;
  const claim = readActiveOfferClaim();
  if (claim?.campaignId === "pdp_stall") return false;
  if (lines.length !== 1) return false;
  const line = lines[0];
  const snapshot = readJson<BagLeaveSnapshot | null>(BAG_LEAVE_KEY, null);
  if (!snapshot || snapshot.beganCheckout) return false;
  const elapsed = Date.now() - snapshot.leftAt;
  const day = 24 * 60 * 60 * 1000;
  if (elapsed < day || elapsed > 7 * day) return false;
  if (offerLineFingerprint(line) !== snapshot.fingerprint) return false;
  if (line.quantity !== 1) return false;
  return true;
}
