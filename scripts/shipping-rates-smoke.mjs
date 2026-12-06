/**
 * Smoke-check size-based shipping math (no Next server required).
 *
 * Run: node scripts/shipping-rates-smoke.mjs
 */

const SHIPPING = { a4: 12, s13x19: 15, a2: 27, a1: 35, s30x40: 46 };
const FREE_US = new Set(["a4", "s13x19"]);

function unitShipping(sizeId, country = "US") {
  if (country === "US" && FREE_US.has(sizeId)) return 0;
  return SHIPPING[sizeId];
}

function priceBag(lines, country = "US") {
  let shipping = 0;
  for (const line of lines) {
    shipping += unitShipping(line.sizeId, country) * line.quantity;
  }
  return { shipping, handling: 0, delivery: shipping };
}

const tests = [
  {
    name: "US A4 free (unframed)",
    lines: [{ sizeId: "a4", frameId: "unframed", quantity: 1 }],
    country: "US",
    expect: { shipping: 0 },
  },
  {
    name: "US 13 × 19 free (framed)",
    lines: [{ sizeId: "s13x19", frameId: "framed", quantity: 1 }],
    country: "US",
    expect: { shipping: 0 },
  },
  {
    name: "Canada A4 still $12",
    lines: [{ sizeId: "a4", frameId: "unframed", quantity: 1 }],
    country: "CA",
    expect: { shipping: 12 },
  },
  {
    name: "Canada 13 × 19 still $15",
    lines: [{ sizeId: "s13x19", frameId: "unframed", quantity: 1 }],
    country: "CA",
    expect: { shipping: 15 },
  },
  {
    name: "30×40 unframed anchor (US)",
    lines: [{ sizeId: "s30x40", frameId: "unframed", quantity: 1 }],
    country: "US",
    expect: { shipping: 46 },
  },
  {
    name: "30×40 framed same rate",
    lines: [{ sizeId: "s30x40", frameId: "framed", quantity: 1 }],
    country: "US",
    expect: { shipping: 46 },
  },
  {
    name: "A2 US",
    lines: [{ sizeId: "a2", frameId: "unframed", quantity: 1 }],
    country: "US",
    expect: { shipping: 27 },
  },
  {
    name: "A1 US",
    lines: [{ sizeId: "a1", frameId: "unframed", quantity: 1 }],
    country: "US",
    expect: { shipping: 35 },
  },
  {
    name: "US mixed A4 + 13 × 19 free",
    lines: [
      { sizeId: "a4", frameId: "unframed", quantity: 1 },
      { sizeId: "s13x19", frameId: "unframed", quantity: 1 },
    ],
    country: "US",
    expect: { shipping: 0 },
  },
  {
    name: "US 13 × 19 + 30 × 40",
    lines: [
      { sizeId: "s13x19", frameId: "framed", quantity: 1 },
      { sizeId: "s30x40", frameId: "unframed", quantity: 1 },
    ],
    country: "US",
    expect: { shipping: 46 },
  },
  {
    name: "Canada mixed A4 + 13 × 19",
    lines: [
      { sizeId: "a4", frameId: "unframed", quantity: 1 },
      { sizeId: "s13x19", frameId: "unframed", quantity: 1 },
    ],
    country: "CA",
    expect: { shipping: 12 + 15 },
  },
];

console.log("Size-based shipping (US free on A4 / 13 × 19; Canada and large sizes charged):\n");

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
  { name: "A4 Classic framed print", print: 34.99, sizeId: "a4", note: "free US shipping" },
  { name: "13×19 Classic framed print", print: 49.99, sizeId: "s13x19", note: "free US shipping" },
  { name: "30×40 Classic framed print", print: 108.99, sizeId: "s30x40", note: "plus shipping" },
];
console.log("\nPDP print display (no delivered totals on page):\n");
for (const caseRow of pdpCases) {
  const free = FREE_US.has(caseRow.sizeId);
  const note = free ? "free US shipping" : "plus shipping";
  const ship = unitShipping(caseRow.sizeId, "US");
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
