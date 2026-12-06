/**
 * Smoke-check size × frame shipping math (no Next server required).
 *
 * Run: node scripts/shipping-rates-smoke.mjs
 */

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

function unitShipping(sizeId, frameId = "unframed", country = "US") {
  if (country === "US" && isFreeUsShipping(sizeId, frameId)) return 0;
  return SHIPPING[sizeId][shippingFrameKey(frameId)];
}

function priceBag(lines, country = "US") {
  let shipping = 0;
  for (const line of lines) {
    shipping += unitShipping(line.sizeId, line.frameId, country) * line.quantity;
  }
  return { shipping, handling: 0, delivery: shipping };
}

const tests = [
  {
    name: "US A4 unframed free",
    lines: [{ sizeId: "a4", frameId: "unframed", quantity: 1 }],
    country: "US",
    expect: { shipping: 0 },
  },
  {
    name: "US A4 framed charged",
    lines: [{ sizeId: "a4", frameId: "framed", quantity: 1 }],
    country: "US",
    expect: { shipping: 19 },
  },
  {
    name: "US 13 × 19 unframed charged",
    lines: [{ sizeId: "s13x19", frameId: "unframed", quantity: 1 }],
    country: "US",
    expect: { shipping: 10 },
  },
  {
    name: "US 13 × 19 framed charged",
    lines: [{ sizeId: "s13x19", frameId: "framed", quantity: 1 }],
    country: "US",
    expect: { shipping: 23 },
  },
  {
    name: "Canada A4 unframed catalog",
    lines: [{ sizeId: "a4", frameId: "unframed", quantity: 1 }],
    country: "CA",
    expect: { shipping: 10 },
  },
  {
    name: "Canada 13 × 19 unframed catalog",
    lines: [{ sizeId: "s13x19", frameId: "unframed", quantity: 1 }],
    country: "CA",
    expect: { shipping: 10 },
  },
  {
    name: "30×40 unframed (US)",
    lines: [{ sizeId: "s30x40", frameId: "unframed", quantity: 1 }],
    country: "US",
    expect: { shipping: 14 },
  },
  {
    name: "30×40 framed (US)",
    lines: [{ sizeId: "s30x40", frameId: "framed", quantity: 1 }],
    country: "US",
    expect: { shipping: 46 },
  },
  {
    name: "A2 unframed US",
    lines: [{ sizeId: "a2", frameId: "unframed", quantity: 1 }],
    country: "US",
    expect: { shipping: 10 },
  },
  {
    name: "A2 framed US",
    lines: [{ sizeId: "a2", frameId: "framed", quantity: 1 }],
    country: "US",
    expect: { shipping: 27 },
  },
  {
    name: "A1 unframed US",
    lines: [{ sizeId: "a1", frameId: "unframed", quantity: 1 }],
    country: "US",
    expect: { shipping: 12 },
  },
  {
    name: "US A4 unframed + 13 × 19 unframed",
    lines: [
      { sizeId: "a4", frameId: "unframed", quantity: 1 },
      { sizeId: "s13x19", frameId: "unframed", quantity: 1 },
    ],
    country: "US",
    expect: { shipping: 10 },
  },
  {
    name: "US 13 × 19 framed + 30 × 40 unframed",
    lines: [
      { sizeId: "s13x19", frameId: "framed", quantity: 1 },
      { sizeId: "s30x40", frameId: "unframed", quantity: 1 },
    ],
    country: "US",
    expect: { shipping: 23 + 14 },
  },
  {
    name: "Canada mixed A4 + 13 × 19 unframed",
    lines: [
      { sizeId: "a4", frameId: "unframed", quantity: 1 },
      { sizeId: "s13x19", frameId: "unframed", quantity: 1 },
    ],
    country: "CA",
    expect: { shipping: 10 + 10 },
  },
  {
    name: "US wall_mount uses unframed rate",
    lines: [{ sizeId: "s13x19", frameId: "wall_mount", quantity: 1 }],
    country: "US",
    expect: { shipping: 10 },
  },
];

console.log("Size × frame shipping (US free only on A4 unframed):\n");

let failed = 0;
for (const test of tests) {
  const got = priceBag(test.lines, test.country);
  const ok = got.shipping === test.expect.shipping && got.handling === 0;
  if (!ok) {
    failed += 1;
    console.log(`FAIL ${test.name}: expected ship $${test.expect.shipping}, got $${got.shipping}`);
  } else {
    console.log(`OK   ${test.name}: ship $${got.shipping}`);
  }
}

// PDP chips / sticky / Add to bag show print only; ship $ stays in cart/checkout.
const pdpCases = [
  { name: "A4 Classic unframed print", print: 14.99, sizeId: "a4", frameId: "unframed", note: "free US shipping" },
  { name: "A4 Classic framed print", print: 34.99, sizeId: "a4", frameId: "framed", note: "plus shipping" },
  { name: "13×19 Classic framed print", print: 49.99, sizeId: "s13x19", frameId: "framed", note: "plus shipping" },
  { name: "30×40 Classic framed print", print: 108.99, sizeId: "s30x40", frameId: "framed", note: "plus shipping" },
];
console.log("\nPDP print display (no delivered totals on page):\n");
for (const caseRow of pdpCases) {
  const free = isFreeUsShipping(caseRow.sizeId, caseRow.frameId);
  const note = free ? "free US shipping" : "plus shipping";
  const ship = unitShipping(caseRow.sizeId, caseRow.frameId, "US");
  if (note !== caseRow.note || (free && ship !== 0) || (!free && ship === 0)) {
    failed += 1;
    console.log(`FAIL ${caseRow.name}: expected print $${caseRow.print} · ${caseRow.note}`);
  } else {
    console.log(`OK   ${caseRow.name}: display $${caseRow.print} · ${note} (ship $${ship} at checkout)`);
  }
}

if (failed) {
  console.error(`\n${failed} shipping smoke case(s) failed.`);
  process.exit(1);
}

console.log("\nAll shipping smoke cases passed.");
