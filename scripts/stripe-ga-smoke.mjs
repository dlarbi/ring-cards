/**
 * Stripe/GA smoke check for a running shop (see .cursor/rules/preserve-stripe-ga-live.mdc):
 * the home page loads GA with the production Measurement ID, the checkout page's
 * scripts carry a live Stripe publishable key and no test or secret key, and
 * POST /api/pay/intent prices a fixed two-print order and answers `ready`.
 *
 * Run: node scripts/stripe-ga-smoke.mjs [baseUrl] [--static-dir=<path>] [--skip-intent] [--max-requests=N]
 *      (baseUrl defaults to http://localhost:3000)
 *
 *  --static-dir=<path>  the `.next/static` folder of a local build; every checkout
 *                       script the host serves must exist there, which proves the
 *                       host is serving that build.
 *  --skip-intent        local builds only: a local server has no Stripe secret key,
 *                       so the intent call is left out.
 *  --max-requests=N     lowers the request limit.
 *
 * Against any host that is not a local build this sends one request at a time
 * with a pause in between, never more than 38 (the SEO smoke stops at 35 and one
 * production pass may send 75 in total, see .cursor/rules/smoke-request-limit.mdc),
 * and stops if the host is slow to answer. Each run against production leaves one
 * unconfirmed PaymentIntent in Stripe; nothing is charged.
 *
 * Prints pass or fail only, never a key value. Exits 1 if a check fails and 2 if
 * the run was stopped.
 */

import { existsSync } from "node:fs";
import { join } from "node:path";

const GA_ID = "G-5VST6E1HEK";
const REQUEST_LIMIT = 38;
const REQUEST_TIMEOUT_MS = 20_000;

/**
 * One A2 Classic unframed and one A2 Classic framed: 49.99 + 109.99, plus 22 + 22 shipping → 20398 cents.
 * Same total on live (39.99 + 89.99 + 37 + 37): A2 unframed delivered dropped $5 and A2 framed rose $5,
 * so pre-smoke can pass before the Gelato pricing swap.
 */
const INTENT_ORDER = {
  lines: [
    { posterId: "dual-fighters", sizeId: "a2", finishId: "classic", frameId: "unframed", quantity: 1 },
    { posterId: "champion-green", sizeId: "a2", finishId: "classic", frameId: "framed", quantity: 1 },
  ],
  shippingMethod: "standard",
  address: {
    email: "smoke@muaythairingcards.com",
    name: "Deploy Smoke",
    line1: "1 Test St",
    line2: "",
    city: "New York",
    region: "NY",
    postalCode: "10001",
    country: "US",
  },
};
const INTENT_AMOUNT_CENTS = 20398;

const USAGE = "Usage: node scripts/stripe-ga-smoke.mjs [baseUrl] [--static-dir=<path>] [--skip-intent] [--max-requests=N]";
const args = process.argv.slice(2);
const flags = args.filter(arg => arg.startsWith("--"));
const unknownFlag = flags.find(
  flag => flag !== "--skip-intent" && !/^--max-requests=\d+$/.test(flag) && !/^--static-dir=.+$/.test(flag),
);
if (unknownFlag) {
  console.error(`Unknown option ${unknownFlag}. ${USAGE}`);
  process.exit(2);
}
const flagValue = name => flags.find(flag => flag.startsWith(`--${name}=`))?.slice(name.length + 3);

const baseUrl = (args.find(arg => !arg.startsWith("--")) ?? "http://localhost:3000").replace(/\/$/, "");
const isLocal = ["localhost", "127.0.0.1", "[::1]"].includes(new URL(baseUrl).hostname);
const skipIntent = flags.includes("--skip-intent");
if (skipIntent && !isLocal) {
  console.error("--skip-intent is for local builds only; production must answer the intent call.");
  process.exit(2);
}
const staticDir = flagValue("static-dir");
const requestLimit = Math.min(REQUEST_LIMIT, Number(flagValue("max-requests") ?? Infinity));
const pauseMs = isLocal ? 0 : 400;
const slowMs = isLocal ? Infinity : 8_000;

let failures = 0;
let requestCount = 0;

function check(name, ok, detail = "") {
  if (!ok) failures += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
}

const requestSummary = () => `Requests sent: ${requestCount} of ${requestLimit} allowed.`;

/** Ends the run without sending anything further. */
function stop(reason) {
  console.log(`\nSTOPPED  ${reason}`);
  console.log(requestSummary());
  process.exit(2);
}

/** The only place a request is sent from: counted, limited, one at a time, never following redirects. */
async function request(path, options = {}) {
  if (requestCount >= requestLimit) stop(`The limit of ${requestLimit} requests is reached; not sending another.`);
  if (requestCount > 0 && pauseMs > 0) await new Promise(resolve => setTimeout(resolve, pauseMs));
  requestCount += 1;
  const started = Date.now();
  let response;
  let text;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      redirect: "manual",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      ...options,
    });
    text = await response.text();
  } catch (error) {
    stop(`${path} did not answer (${error.name}).`);
  }
  const elapsed = Date.now() - started;
  if (elapsed > slowMs) stop(`${path} took ${elapsed} ms to answer; the host is struggling, so the run ends here.`);
  return { status: response.status, text };
}

/** Stripe error text can quote part of a key, so anything shaped like one is masked before printing. */
const withoutKeys = text => String(text ?? "").replace(/\b[prs]k_(live|test)_\w*/g, "[key]");

console.log(`Stripe/GA smoke: ${baseUrl}\n`);

// GA on the home page
const home = await request("/");
check("/ returns 200", home.status === 200, String(home.status));
check(`/ loads GA with ${GA_ID}`, home.text.includes("gtag") && home.text.includes(GA_ID));

// Stripe publishable key in the checkout page's scripts
const checkout = await request("/checkout");
check("/checkout returns 200", checkout.status === 200, String(checkout.status));
const scripts = [...new Set(checkout.text.match(/\/_next\/static\/[^"'\s\\<>]+?\.js/g) ?? [])].sort();
check("/checkout loads scripts", scripts.length > 0, `${scripts.length} scripts`);

const plannedRequests = requestCount + scripts.length + 1;
if (plannedRequests > requestLimit) {
  stop(
    `/checkout loads ${scripts.length} scripts, so this smoke needs ${plannedRequests} requests, over the limit of ${requestLimit}.`,
  );
}

let scriptsWithLiveKey = 0;
let scriptsWithForbiddenKey = 0;
let scriptsNotLoaded = 0;
let scriptsFromBuild = 0;
for (const path of scripts) {
  const script = await request(path);
  if (script.status !== 200) scriptsNotLoaded += 1;
  if (script.text.includes("pk_live_")) scriptsWithLiveKey += 1;
  if (/pk_test_|sk_test_|sk_live_/.test(script.text)) scriptsWithForbiddenKey += 1;
  if (staticDir) {
    const file = join(staticDir, ...decodeURIComponent(path.slice("/_next/static/".length)).split("/"));
    if (existsSync(file)) scriptsFromBuild += 1;
  }
}
check("checkout scripts all load", scriptsNotLoaded === 0, `${scripts.length - scriptsNotLoaded} of ${scripts.length}`);
check("checkout scripts carry a live Stripe publishable key", scriptsWithLiveKey > 0, `${scriptsWithLiveKey} of ${scripts.length} scripts`);
check("checkout scripts carry no test or secret Stripe key", scriptsWithForbiddenKey === 0, `${scriptsWithForbiddenKey} scripts`);
if (staticDir) {
  check("checkout scripts come from the local build", scriptsFromBuild === scripts.length, `${scriptsFromBuild} of ${scripts.length}`);
}

// Payment intent, priced on the server
if (skipIntent) {
  console.log("SKIP  POST /api/pay/intent  (local build, no Stripe secret key)");
} else {
  const intent = await request("/api/pay/intent", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(INTENT_ORDER),
  });
  let body = {};
  try {
    body = JSON.parse(intent.text);
  } catch {
    body = {};
  }
  check(
    "POST /api/pay/intent is ready",
    intent.status === 200 && body.status === "ready",
    body.status === "ready" ? String(intent.status) : `${intent.status} ${withoutKeys(body.message)}`.trim(),
  );
  check(
    `POST /api/pay/intent charges ${INTENT_AMOUNT_CENTS} cents (A2 unframed + A2 framed, $44 shipping)`,
    body.amount === INTENT_AMOUNT_CENTS,
    `${Number(body.amount) || 0} cents`,
  );
}

console.log(`\n${failures === 0 ? "All checks passed." : `${failures} check(s) failed.`}`);
console.log(requestSummary());
process.exit(failures === 0 ? 0 : 1);
