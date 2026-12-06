/**
 * Smoke-check Phase 2 offer lander pricing (no Next server required).
 *
 * Run: node scripts/offer-landers-smoke.mjs
 */

const PRICES = {
  unframed: { s13x19: { classic: 24.99, premium: 34.99 } },
  framed: { s13x19: { classic: 49.99, premium: 59.99 } },
  wall_mount: { s13x19: { classic: 36.99, premium: 46.99 } },
};

const FREE_US = new Set(["a4", "s13x19"]);
const SHIPPING = { a4: 12, s13x19: 15, a2: 27, a1: 35, s30x40: 46 };

function priceFor(sizeId, finishId, frameId) {
  return PRICES[frameId][sizeId][finishId];
}

function unitShipping(sizeId, country = "US") {
  if (country === "US" && FREE_US.has(sizeId)) return 0;
  return SHIPPING[sizeId];
}

function priceOrder(lines, { country = "US", discount = 0 } = {}) {
  const subtotal = lines.reduce(
    (sum, line) => sum + priceFor(line.sizeId, line.finishId, line.frameId) * line.quantity,
    0,
  );
  let shipping = 0;
  for (const line of lines) shipping += unitShipping(line.sizeId, country) * line.quantity;
  const merchandise = Math.max(0, subtotal - discount);
  return { subtotal, discount, shipping, total: merchandise + shipping };
}

const collectionPosters = ["boxing-1974", "kickline-91", "six-four-1993"];
const collectionList = 24.99 * 3;
const collectionTarget = 59;
const collectionDiscount = Number((collectionList - collectionTarget).toFixed(2));

const tests = [
  {
    name: "A entry 13×19 Classic unframed US",
    lines: [{ sizeId: "s13x19", finishId: "classic", frameId: "unframed", quantity: 1 }],
    country: "US",
    discount: 0,
    expect: { total: 24.99, shipping: 0 },
  },
  {
    name: "A2 13×19 Classic wall mounted US",
    lines: [{ sizeId: "s13x19", finishId: "classic", frameId: "wall_mount", quantity: 1 }],
    country: "US",
    discount: 0,
    expect: { total: 36.99, shipping: 0 },
  },
  {
    name: "B Premium Matte framed 13×19 US",
    lines: [{ sizeId: "s13x19", finishId: "premium", frameId: "framed", quantity: 1 }],
    country: "US",
    discount: 0,
    expect: { total: 59.99, shipping: 0 },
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
    expect: { total: 59, shipping: 0, subtotal: 74.97 },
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
    expect: { total: 59 + 45, shipping: 45 },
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
