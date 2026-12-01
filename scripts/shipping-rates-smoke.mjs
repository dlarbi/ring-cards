/**
 * Smoke-check size-based shipping math (no Next server required).
 * Mirrors src/data/checkout.ts — keep in sync when rates change.
 *
 * Run: node scripts/shipping-rates-smoke.mjs
 */

const SHIPPING = { a4: 12, a3: 15, a2: 37, a1: 67, s30x40: 89 };

function price(lines) {
  let shipping = 0;
  for (const line of lines) {
    shipping += SHIPPING[line.sizeId] * line.quantity;
  }
  return { shipping, handling: 0, delivery: shipping };
}

const cases = [
  {
    name: "A3 ≈ 11×19 anchor (unframed)",
    lines: [{ sizeId: "a3", frameId: "unframed", quantity: 1 }],
    expect: { shipping: 15 },
  },
  {
    name: "A3 framed same rate (no surcharge)",
    lines: [{ sizeId: "a3", frameId: "framed", quantity: 1 }],
    expect: { shipping: 15 },
  },
  {
    name: "30×40 unframed anchor",
    lines: [{ sizeId: "s30x40", frameId: "unframed", quantity: 1 }],
    expect: { shipping: 89 },
  },
  {
    name: "30×40 framed same rate",
    lines: [{ sizeId: "s30x40", frameId: "framed", quantity: 1 }],
    expect: { shipping: 89 },
  },
  {
    name: "A4 floor",
    lines: [{ sizeId: "a4", frameId: "unframed", quantity: 1 }],
    expect: { shipping: 12 },
  },
  {
    name: "A2 interpolated",
    lines: [{ sizeId: "a2", frameId: "unframed", quantity: 1 }],
    expect: { shipping: 37 },
  },
  {
    name: "A1 interpolated",
    lines: [{ sizeId: "a1", frameId: "unframed", quantity: 1 }],
    expect: { shipping: 67 },
  },
  {
    name: "multi-item sum",
    lines: [
      { sizeId: "a3", frameId: "framed", quantity: 1 },
      { sizeId: "s30x40", frameId: "unframed", quantity: 1 },
    ],
    expect: { shipping: 15 + 89 },
  },
  {
    name: "qty 2 sums",
    lines: [{ sizeId: "a3", frameId: "unframed", quantity: 2 }],
    expect: { shipping: 30 },
  },
];

let failed = 0;
console.log("Size-based shipping (standard only; framed = unframed):\n");
console.log("| Size   | Shipping |");
console.log("|--------|----------|");
for (const sizeId of Object.keys(SHIPPING)) {
  console.log(`| ${sizeId.padEnd(6)} | $${String(SHIPPING[sizeId]).padStart(3)}     |`);
}
console.log("\nNo Express. No framed surcharge. Multi-item = sum per unit.\n");

for (const test of cases) {
  const got = price(test.lines);
  const ok = got.shipping === test.expect.shipping && got.handling === 0;
  if (!ok) {
    failed += 1;
    console.error(`FAIL ${test.name}: got`, got, "expected", test.expect);
  } else {
    console.log(`OK   ${test.name}: ship $${got.shipping}`);
  }
}

if (failed) {
  console.error(`\n${failed} case(s) failed`);
  process.exit(1);
}
console.log("\nAll shipping smoke cases passed.");
