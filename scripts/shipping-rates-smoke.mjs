/**
 * Smoke-check size-based shipping math (no Next server required).
 * Mirrors src/data/checkout.ts — keep in sync when rates change.
 *
 * Run: node scripts/shipping-rates-smoke.mjs
 */

const UNFRAMED = { a4: 12, a3: 15, a2: 37, a1: 67, s30x40: 89 };
const FRAMED_ADD = { a4: 16, a3: 20, a2: 25, a1: 31, s30x40: 40 };
const MULTIPLIER = { standard: 1, express: 1.75 };

function price(lines, methodId) {
  let baseShipping = 0;
  let baseHandling = 0;
  for (const line of lines) {
    baseShipping += UNFRAMED[line.sizeId] * line.quantity;
    baseHandling += (line.frameId === "framed" ? FRAMED_ADD[line.sizeId] : 0) * line.quantity;
  }
  const m = MULTIPLIER[methodId];
  return {
    shipping: Math.round(baseShipping * m),
    handling: Math.round(baseHandling * m),
    delivery: Math.round(baseShipping * m) + Math.round(baseHandling * m),
  };
}

const cases = [
  {
    name: "A3 unframed ≈ 11×19 anchor",
    lines: [{ sizeId: "a3", frameId: "unframed", quantity: 1 }],
    method: "standard",
    expect: { shipping: 15, handling: 0 },
  },
  {
    name: "30×40 unframed anchor",
    lines: [{ sizeId: "s30x40", frameId: "unframed", quantity: 1 }],
    method: "standard",
    expect: { shipping: 89, handling: 0 },
  },
  {
    name: "A4 unframed floor",
    lines: [{ sizeId: "a4", frameId: "unframed", quantity: 1 }],
    method: "standard",
    expect: { shipping: 12, handling: 0 },
  },
  {
    name: "A2 unframed interpolated",
    lines: [{ sizeId: "a2", frameId: "unframed", quantity: 1 }],
    method: "standard",
    expect: { shipping: 37, handling: 0 },
  },
  {
    name: "A1 unframed interpolated",
    lines: [{ sizeId: "a1", frameId: "unframed", quantity: 1 }],
    method: "standard",
    expect: { shipping: 67, handling: 0 },
  },
  {
    name: "A3 framed (tube + box adder)",
    lines: [{ sizeId: "a3", frameId: "framed", quantity: 1 }],
    method: "standard",
    expect: { shipping: 15, handling: 20 },
  },
  {
    name: "30×40 framed",
    lines: [{ sizeId: "s30x40", frameId: "framed", quantity: 1 }],
    method: "standard",
    expect: { shipping: 89, handling: 40 },
  },
  {
    name: "multi-item sum (A3 tube + 30×40 framed)",
    lines: [
      { sizeId: "a3", frameId: "unframed", quantity: 1 },
      { sizeId: "s30x40", frameId: "framed", quantity: 1 },
    ],
    method: "standard",
    expect: { shipping: 15 + 89, handling: 40 },
  },
  {
    name: "qty 2 A3 unframed sums",
    lines: [{ sizeId: "a3", frameId: "unframed", quantity: 2 }],
    method: "standard",
    expect: { shipping: 30, handling: 0 },
  },
  {
    name: "express uplift on A3",
    lines: [{ sizeId: "a3", frameId: "unframed", quantity: 1 }],
    method: "express",
    expect: { shipping: Math.round(15 * 1.75), handling: 0 },
  },
];

let failed = 0;
console.log("Size-based shipping rate table (standard, unframed / framed total):\n");
console.log("| Size   | Unframed | Framed (ship+handle) |");
console.log("|--------|----------|----------------------|");
for (const sizeId of Object.keys(UNFRAMED)) {
  const u = UNFRAMED[sizeId];
  const f = u + FRAMED_ADD[sizeId];
  console.log(`| ${sizeId.padEnd(6)} | $${String(u).padStart(3)}     | $${String(f).padStart(3)}                 |`);
}
console.log("\nMulti-item policy: sum per unit (not max+adders).\n");

for (const test of cases) {
  const got = price(test.lines, test.method);
  const ok = got.shipping === test.expect.shipping && got.handling === test.expect.handling;
  if (!ok) {
    failed += 1;
    console.error(`FAIL ${test.name}: got`, got, "expected", test.expect);
  } else {
    console.log(`OK   ${test.name}: ship $${got.shipping}` + (got.handling ? ` + handle $${got.handling}` : ""));
  }
}

if (failed) {
  console.error(`\n${failed} case(s) failed`);
  process.exit(1);
}
console.log("\nAll shipping smoke cases passed.");
