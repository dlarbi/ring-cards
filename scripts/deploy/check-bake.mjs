/**
 * Bake check for a finished `next build` (step 3 of .cursor/rules/preserve-stripe-ga-live.mdc):
 * the client scripts carry a live Stripe publishable key and the GA Measurement ID,
 * and nothing that ships carries a test key or a secret key.
 *
 * Run: node scripts/deploy/check-bake.mjs <build checkout> <GA Measurement ID>
 *
 * Prints counts only, never a key value. Exits 1 if a check fails.
 */

import { readdirSync, statSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join, sep } from "node:path";

const [buildDir, gaId] = process.argv.slice(2);
if (!buildDir || !gaId) {
  console.error("Usage: node scripts/deploy/check-bake.mjs <build checkout> <GA Measurement ID>");
  process.exit(2);
}

function filesUnder(dir) {
  const found = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...filesUnder(path));
    else if (entry.isFile()) found.push(path);
  }
  return found;
}

const staticDir = join(buildDir, ".next", "static");
const serverDir = join(buildDir, ".next", "standalone", ".next");
for (const dir of [staticDir, serverDir]) {
  if (!statSync(dir, { throwIfNoEntry: false })?.isDirectory()) {
    console.error(`FAIL  ${dir} is missing; run the build first.`);
    process.exit(1);
  }
}

let failures = 0;
function check(name, ok, detail) {
  if (!ok) failures += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}  (${detail})`);
}

// deploy.ps1 copies the client scripts into the standalone folder before packaging; that copy is not read again.
const staticCopy = join(serverDir, "static") + sep;
const shipped = [
  ...filesUnder(staticDir).map(path => ({ path, isClientScript: path.endsWith(".js") })),
  ...filesUnder(serverDir)
    .filter(path => !path.startsWith(staticCopy))
    .map(path => ({ path, isClientScript: false })),
];

// Each file is read once, a few at a time: the first read of a fresh build is the slow part on Windows.
let clientScripts = 0;
let withLiveKey = 0;
let withGa = 0;
let withForbiddenKey = 0;
let next = 0;
async function worker() {
  while (next < shipped.length) {
    const { path, isClientScript } = shipped[next++];
    const text = await readFile(path, "latin1");
    if (/pk_test_|sk_test_|sk_live_/.test(text)) withForbiddenKey += 1;
    if (isClientScript) {
      clientScripts += 1;
      if (text.includes("pk_live_")) withLiveKey += 1;
      if (text.includes(gaId)) withGa += 1;
    }
  }
}
await Promise.all(Array.from({ length: 8 }, worker));

check("client scripts carry a live Stripe publishable key", withLiveKey > 0, `${withLiveKey} of ${clientScripts} scripts`);
check(`client scripts carry ${gaId}`, withGa > 0, `${withGa} of ${clientScripts} scripts`);
check("nothing that ships carries a test or secret Stripe key", withForbiddenKey === 0, `${withForbiddenKey} of ${shipped.length} files`);

process.exit(failures === 0 ? 0 : 1);
