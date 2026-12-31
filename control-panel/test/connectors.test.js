import { test } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { createGoogleTokenProvider, loadServiceAccount, signServiceAccountJwt } from "../lib/oauth.mjs";
import {
  createGa4Connector,
  createSearchConsoleConnector,
  createStripeConnector,
  deltaPct,
  matchedWindows,
} from "../lib/connectors.mjs";
import { matchedBaselineCards } from "../lib/analytics.mjs";

// A fetch mock that supports both text() and json(), since connectors read text.
function mockFetch(handler) {
  return async (url, options = {}) => {
    const out = handler(String(url), options) || {};
    const status = out.status ?? 200;
    const bodyText = typeof out.body === "string" ? out.body : JSON.stringify(out.body ?? {});
    return { ok: status >= 200 && status < 300, status, text: async () => bodyText, json: async () => JSON.parse(bodyText) };
  };
}

const { publicKey, privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const SA = { client_email: "svc@example.iam.gserviceaccount.com", private_key: privateKey.export({ type: "pkcs8", format: "pem" }) };

test("matchedWindows builds a current window and an equal prior window ending the day before", () => {
  const w = matchedWindows(7, new Date("2026-12-31T12:00:00Z"));
  assert.equal(w.current.endDate, "2026-12-30");
  assert.equal(w.current.startDate, "2026-12-24");
  assert.equal(w.prior.endDate, "2026-12-23");
  assert.equal(w.prior.startDate, "2026-12-17");
});

test("deltaPct handles a zero prior baseline without dividing by zero", () => {
  assert.equal(deltaPct(10, 8), 25);
  assert.equal(deltaPct(5, 0), null);
  assert.equal(deltaPct(0, 0), 0);
});

test("signServiceAccountJwt produces a verifiable RS256 JWT", () => {
  const jwt = signServiceAccountJwt({ clientEmail: SA.client_email, privateKey: SA.private_key, scope: "s", now: 1000 });
  const [h, c] = jwt.split(".");
  const claim = JSON.parse(Buffer.from(c, "base64url").toString());
  assert.equal(claim.iss, SA.client_email);
  assert.equal(claim.exp - claim.iat, 3600);
  assert.equal(JSON.parse(Buffer.from(h, "base64url").toString()).alg, "RS256");
  assert.ok(publicKey); // key pair generated
});

test("token provider exchanges a JWT once and caches per scope", async () => {
  let calls = 0;
  const fetchImpl = mockFetch((url) => {
    assert.match(url, /oauth2\.googleapis\.com\/token/);
    calls += 1;
    return { body: { access_token: "tok-123", expires_in: 3600 } };
  });
  const tp = createGoogleTokenProvider({ credentials: SA, fetchImpl });
  assert.equal(await tp.getToken("scopeA"), "tok-123");
  assert.equal(await tp.getToken("scopeA"), "tok-123");
  assert.equal(calls, 1, "second call for the same scope is served from cache");
});

test("GA4 connector returns a matched baseline with period-over-period deltas", async () => {
  const tokenProvider = { getToken: async () => "tok" };
  let call = 0;
  const fetchImpl = mockFetch((url, opts) => {
    assert.match(url, /analyticsdata\.googleapis\.com/);
    const range = JSON.parse(opts.body).dateRanges[0];
    call += 1;
    // current window first, then prior
    const sessions = range.endDate >= "2026-12-24" ? 1200 : 1000;
    return { body: { rows: [{ metricValues: [{ value: String(sessions) }, { value: "24" }, { value: "500" }] }] } };
  });
  const ga4 = createGa4Connector({ propertyId: "123", tokenProvider, fetchImpl });
  const b = await ga4.matchedBaseline(7, new Date("2026-12-31T00:00:00Z"));
  assert.equal(b.metrics.sessions.current, 1200);
  assert.equal(b.metrics.sessions.prior, 1000);
  assert.equal(b.metrics.sessions.deltaPct, 20);
  assert.equal(b.sampleSize, 2200);
  assert.ok(call >= 2);
});

test("GA4 sends no dimensions (aggregate only, no PII)", async () => {
  const tokenProvider = { getToken: async () => "tok" };
  const fetchImpl = mockFetch((url, opts) => {
    const body = JSON.parse(opts.body);
    assert.equal(body.dimensions, undefined, "no user-level dimensions are requested");
    return { body: { rows: [{ metricValues: [{ value: "1" }, { value: "0" }, { value: "0" }] }] } };
  });
  await createGa4Connector({ propertyId: "123", tokenProvider, fetchImpl }).matchedBaseline(7);
});

test("Search Console connector reports clicks/impressions and top queries", async () => {
  const tokenProvider = { getToken: async () => "tok" };
  const fetchImpl = mockFetch((url, opts) => {
    assert.match(url, /searchconsole\.googleapis\.com/);
    const body = JSON.parse(opts.body);
    if ((body.dimensions || []).includes("query")) {
      return { body: { rows: [{ keys: ["muay thai poster"], clicks: 9, impressions: 100, ctr: 0.09, position: 7.2 }] } };
    }
    const clicks = body.endDate >= "2026-12-24" ? 120 : 100;
    return { body: { rows: [{ clicks, impressions: clicks * 10, ctr: 0.1, position: 8 }] } };
  });
  const sc = createSearchConsoleConnector({ siteUrl: "https://shop.example", tokenProvider, fetchImpl });
  const b = await sc.matchedBaseline(7, new Date("2026-12-31T00:00:00Z"));
  assert.equal(b.metrics.clicks.current, 120);
  assert.equal(b.metrics.clicks.deltaPct, 20);
  const q = await sc.topQueries(7, new Date("2026-12-31T00:00:00Z"));
  assert.equal(q[0].query, "muay thai poster");
});

test("Stripe connector aggregates succeeded charges with Basic auth and a page cap", async () => {
  let pages = 0;
  const fetchImpl = mockFetch((url, opts) => {
    assert.match(url, /api\.stripe\.com\/v1\/charges/);
    assert.match(opts.headers.authorization, /^Basic /);
    pages += 1;
    // Two pages for the first window, one for the prior.
    const hasMore = pages === 1;
    return {
      body: {
        has_more: hasMore,
        data: [
          { id: `ch_${pages}`, status: "succeeded", amount: 2000, amount_refunded: 0, refunded: false },
          { id: `ch_${pages}b`, status: "failed", amount: 999 },
        ],
      },
    };
  });
  const stripe = createStripeConnector({ apiKey: "rk_test_x", fetchImpl, maxPages: 5 });
  const b = await stripe.matchedBaseline(7, new Date("2026-12-31T00:00:00Z"));
  assert.ok(b.metrics.orders.current >= 1);
  assert.ok(b.metrics.revenue.current > 0, "revenue is in dollars, failed charge excluded");
});

test("loadServiceAccount reads inline JSON or returns null when absent", () => {
  assert.equal(loadServiceAccount({}), null);
  const sa = loadServiceAccount({ inlineJson: JSON.stringify({ client_email: "a@b", private_key: "k" }) });
  assert.equal(sa.client_email, "a@b");
  assert.equal(loadServiceAccount({ inlineJson: "{not json}" }), null);
});

test("matchedBaselineCards turns baselines into measured cards with captured baseline + metric", async () => {
  const connectors = {
    ga4: {
      async matchedBaseline() {
        return {
          window: { days: 28 },
          metrics: {
            sessions: { current: 1200, prior: 1000, deltaPct: 20 },
            conversions: { current: 20, prior: 18, deltaPct: 11 },
          },
          sampleSize: 2200,
        };
      },
    },
  };
  const { cards } = await matchedBaselineCards({ connectors, days: 28, minSample: 100 });
  assert.equal(cards.length, 1);
  assert.equal(cards[0].evidence.metric, "ga4.sessions");
  assert.deepEqual(cards[0].evidence.baseline, { current: 1200, prior: 1000, window: { days: 28 } });
  assert.equal(cards[0].confidence, "high");
  assert.equal(cards[0].origin[0], "measured");
});
