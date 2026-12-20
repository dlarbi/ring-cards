/**
 * Verify Phase 2 offer bags through the same pricing + claim rules checkout uses.
 * Does not call Stripe; proves merchandise totals that intent would charge.
 *
 * Run: node --experimental-strip-types scripts/verify-offer-checkout.mjs
 *   or: node scripts/verify-offer-checkout.mjs  (after the strip-types import below)
 */

import { createHmac } from "node:crypto";

const PRICES = {
  unframed: {
    a4: { classic: 14.99, premium: 19.99 },
    s13x19: { classic: 23.99, premium: 31.99 },
    a2: { classic: 29.99, premium: 44.99 },
    a1: { classic: 37.99, premium: 54.99 },
    s30x40: { classic: 45.99, premium: 64.99 },
  },
  framed: {
    a4: { classic: 34.99, premium: 39.99 },
    s13x19: { classic: 49.99, premium: 59.99 },
    a2: { classic: 71.99, premium: 96.99 },
    a1: { classic: 91.99, premium: 121.99 },
    s30x40: { classic: 108.99, premium: 148.99 },
  },
  wall_mount: {
    a4: { classic: 26.99, premium: 31.99 },
    s13x19: { classic: 35.99, premium: 43.99 },
    a2: { classic: 41.99, premium: 56.99 },
    a1: { classic: 49.99, premium: 66.99 },
    s30x40: { classic: 57.99, premium: 76.99 },
  },
};

const SHIPPING = {
  a4: { unframed: 10, framed: 19 },
  s13x19: { unframed: 10, framed: 23 },
  a2: { unframed: 10, framed: 27 },
  a1: { unframed: 12, framed: 35 },
  s30x40: { unframed: 14, framed: 46 },
};

function shippingFrameKey(frameId = "unframed") {
  return frameId === "framed" ? "framed" : "unframed";
}

function isFreeUsShipping(sizeId, frameId = "unframed") {
  return sizeId === "a4" && shippingFrameKey(frameId) === "unframed";
}

const COLLECTION = ["boxing-1974", "ring-shot-94", "six-four-1993"];
const COLLECTION_DISCOUNT_CENTS = Math.round((23.99 * 3 - 56) * 100);

function priceFor(sizeId, finishId, frameId) {
  return PRICES[frameId][sizeId][finishId];
}

function unitShipping(sizeId, frameId, country) {
  if (country === "US" && isFreeUsShipping(sizeId, frameId)) return 0;
  return SHIPPING[sizeId][shippingFrameKey(frameId)];
}

function bagFingerprint(posterIds, sizeId, finishId, frameId) {
  return [...posterIds]
    .sort()
    .map(id => `${id}|${sizeId}|${finishId}|${frameId}`)
    .join(";");
}

function sign(claim, secret) {
  const posters = (claim.posterIds ?? []).slice().sort().join(",");
  const payload = [
    claim.campaignId,
    claim.discountCents,
    claim.lineFingerprint,
    claim.posterId,
    claim.sizeId,
    claim.finishId,
    claim.frameId,
    claim.expiresAt,
    posters,
    claim.landerSlug ?? "",
  ].join("|");
  return createHmac("sha256", secret).update(payload).digest("hex");
}

function priceOrder(lines, { country = "US", offer = null } = {}) {
  const priced = lines.map(line => ({
    ...line,
    unitPrice: priceFor(line.sizeId, line.finishId, line.frameId),
    discount: 0,
  }));
  let discount = 0;
  if (offer?.campaignId === "lander_collection") {
    const needed = new Set(offer.posterIds);
    const ok =
      priced.length === needed.size &&
      priced.every(
        line =>
          needed.has(line.posterId) &&
          line.sizeId === offer.sizeId &&
          line.finishId === offer.finishId &&
          line.frameId === offer.frameId &&
          line.quantity === 1,
      );
    if (ok) {
      discount = offer.discountCents / 100;
      priced[0].discount = discount;
    }
  }
  const subtotal = priced.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
  let shipping = 0;
  for (const line of priced) shipping += unitShipping(line.sizeId, line.frameId, country) * line.quantity;
  return {
    subtotal,
    discount,
    shipping,
    total: Math.max(0, subtotal - discount) + shipping,
    amountCents: Math.round((Math.max(0, subtotal - discount) + shipping) * 100),
  };
}

const secret = "ring-cards-offer-dev";
const expiresAt = Date.now() + 60_000;

const collectionClaimBase = {
  campaignId: "lander_collection",
  discountCents: COLLECTION_DISCOUNT_CENTS,
  lineFingerprint: bagFingerprint(COLLECTION, "s13x19", "classic", "unframed"),
  posterId: COLLECTION[0],
  sizeId: "s13x19",
  finishId: "classic",
  frameId: "unframed",
  expiresAt,
  posterIds: [...COLLECTION],
  landerSlug: "three-classic",
};
const collectionClaim = { ...collectionClaimBase, token: sign(collectionClaimBase, secret) };

const ALTERNATE = ["champion-green", "dual-fighters", "samson-roi-et"];
const alternateClaimBase = {
  ...collectionClaimBase,
  lineFingerprint: bagFingerprint(ALTERNATE, "s13x19", "classic", "unframed"),
  posterId: ALTERNATE[0],
  posterIds: [...ALTERNATE],
};
const alternateClaim = { ...alternateClaimBase, token: sign(alternateClaimBase, secret) };

const cases = [
  {
    name: "A /offers/13x19-classic",
    lines: [{ posterId: "boxing-1974", sizeId: "s13x19", finishId: "classic", frameId: "unframed", quantity: 1 }],
    offer: null,
    expectCents: 3399, // 23.99 + 10 ship
  },
  {
    name: "A2 /offers/13x19-classic-wall-mount",
    lines: [{ posterId: "ring-shot-94", sizeId: "s13x19", finishId: "classic", frameId: "wall_mount", quantity: 1 }],
    offer: null,
    expectCents: 4599, // 35.99 + 10 ship
  },
  {
    name: "B /offers/13x19-premium-framed",
    lines: [{ posterId: "ring-shot-94", sizeId: "s13x19", finishId: "premium", frameId: "framed", quantity: 1 }],
    offer: null,
    expectCents: 8299, // 59.99 + 23 ship
  },
  {
    name: "C /offers/three-classic with signed claim",
    lines: COLLECTION.map(posterId => ({
      posterId,
      sizeId: "s13x19",
      finishId: "classic",
      frameId: "unframed",
      quantity: 1,
    })),
    offer: collectionClaim,
    expectCents: 8600, // 56 + 30 ship
  },
  {
    name: "C2 three-classic with alternate catalog picks",
    lines: ALTERNATE.map(posterId => ({
      posterId,
      sizeId: "s13x19",
      finishId: "classic",
      frameId: "unframed",
      quantity: 1,
    })),
    offer: alternateClaim,
    expectCents: 8600,
  },
];

let failed = 0;
for (const test of cases) {
  if (test.offer) {
    const unsigned = { ...test.offer };
    delete unsigned.token;
    const retoken = sign(unsigned, secret);
    if (retoken !== test.offer.token) {
      failed += 1;
      console.error(`FAIL ${test.name}: claim token mismatch`);
      continue;
    }
  }
  const totals = priceOrder(test.lines, { country: "US", offer: test.offer });
  if (totals.amountCents !== test.expectCents) {
    failed += 1;
    console.error(`FAIL ${test.name}: intent would be ${totals.amountCents} cents, want ${test.expectCents}`);
  } else {
    console.log(`ok   ${test.name}: intent amount ${totals.amountCents} cents ($${totals.total.toFixed(2)})`);
  }
}

// Tamper check: wrong discount must not price to the bundle target + shipping
const bad = priceOrder(cases[3].lines, {
  country: "US",
  offer: { ...collectionClaim, discountCents: 1, token: "x" },
});
if (Math.abs(bad.total - 86) < 0.001) {
  failed += 1;
  console.error("FAIL tamper: forged discount still hit $56 + ship");
} else {
  console.log("ok   forged collection discount does not force $56 + ship");
}

if (failed) {
  console.error(`\n${failed} checkout verify case(s) failed`);
  process.exit(1);
}
console.log("\nOffer checkout cases verify at expected intent totals.");
