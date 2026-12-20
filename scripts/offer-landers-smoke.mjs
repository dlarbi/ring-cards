/**
 * Smoke-check Phase 2 offer lander pricing (no Next server required).
 *
 * Run: node scripts/offer-landers-smoke.mjs
 */

const PRICES = {
  unframed: { s13x19: { classic: 23.99, premium: 31.99 } },
  framed: { s13x19: { classic: 49.99, premium: 59.99 } },
  wall_mount: { s13x19: { classic: 35.99, premium: 43.99 } },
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

function priceFor(sizeId, finishId, frameId) {
  return PRICES[frameId][sizeId][finishId];
}

function unitShipping(sizeId, frameId = "unframed", country = "US") {
  if (country === "US" && isFreeUsShipping(sizeId, frameId)) return 0;
  return SHIPPING[sizeId][shippingFrameKey(frameId)];
}

function priceOrder(lines, { country = "US", discount = 0 } = {}) {
  const subtotal = lines.reduce(
    (sum, line) => sum + priceFor(line.sizeId, line.finishId, line.frameId) * line.quantity,
    0,
  );
  let shipping = 0;
  for (const line of lines) shipping += unitShipping(line.sizeId, line.frameId, country) * line.quantity;
  const merchandise = Math.max(0, subtotal - discount);
  return { subtotal, discount, shipping, total: merchandise + shipping };
}

const collectionPosters = ["boxing-1974", "ring-shot-94", "six-four-1993"];
const collectionList = 23.99 * 3;
const collectionTarget = 56;
const collectionDiscount = Number((collectionList - collectionTarget).toFixed(2));

const tests = [
  {
    name: "A entry 13×19 Classic unframed US",
    lines: [{ sizeId: "s13x19", finishId: "classic", frameId: "unframed", quantity: 1 }],
    country: "US",
    discount: 0,
    expect: { total: 23.99 + 10, shipping: 10 },
  },
  {
    name: "A2 13×19 Classic wall mounted US",
    lines: [{ sizeId: "s13x19", finishId: "classic", frameId: "wall_mount", quantity: 1 }],
    country: "US",
    discount: 0,
    expect: { total: 35.99 + 10, shipping: 10 },
  },
  {
    name: "B Premium Matte framed 13×19 US",
    lines: [{ sizeId: "s13x19", finishId: "premium", frameId: "framed", quantity: 1 }],
    country: "US",
    discount: 0,
    expect: { total: 59.99 + 23, shipping: 23 },
  },
  {
    name: "C three Classic unframed US with bundle discount",
    lines: collectionPosters.map(posterId => ({
      posterId,
      sizeId: "s13x19",
      finishId: "classic",
      frameId: "unframed",
      quantity: 1,
    })),
    country: "US",
    discount: collectionDiscount,
    expect: { total: 56 + 30, shipping: 30, subtotal: 71.97 },
  },
  {
    name: "C Canada still pays shipping per print",
    lines: collectionPosters.map(posterId => ({
      posterId,
      sizeId: "s13x19",
      finishId: "classic",
      frameId: "unframed",
      quantity: 1,
    })),
    country: "CA",
    discount: collectionDiscount,
    expect: { total: 56 + 30, shipping: 30 },
  },
];

let failed = 0;
for (const test of tests) {
  const got = priceOrder(test.lines, { country: test.country, discount: test.discount });
  const ok =
    Math.abs(got.total - test.expect.total) < 0.001 &&
    got.shipping === test.expect.shipping &&
    (test.expect.subtotal === undefined || Math.abs(got.subtotal - test.expect.subtotal) < 0.001);
  if (!ok) {
    failed += 1;
    console.log(`FAIL ${test.name}: got total $${got.total} ship $${got.shipping}`, got);
  } else {
    console.log(`OK   ${test.name}: total $${got.total} ship $${got.shipping}`);
  }
}

if (failed) {
  console.error(`\n${failed} offer lander smoke case(s) failed.`);
  process.exit(1);
}

console.log("\nAll offer lander smoke cases passed.");
