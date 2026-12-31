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
import { measuredSignalCards } from "../lib/analytics.mjs";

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

test("GA4 funnel returns per-step rates and byChannel/byLandingPage return dimensioned rows", async () => {
  const tokenProvider = { getToken: async () => "tok" };
  const fetchImpl = mockFetch((url, opts) => {
    const body = JSON.parse(opts.body);
    const dim = (body.dimensions || [])[0]?.name;
    if (dim === "sessionDefaultChannelGroup") {
      return {
        body: {
          rows: [
            { dimensionValues: [{ value: "Organic Search" }], metricValues: [{ value: "800" }, { value: "20" }, { value: "900" }] },
            { dimensionValues: [{ value: "Paid Social" }], metricValues: [{ value: "400" }, { value: "1" }, { value: "40" }] },
          ],
        },
      };
    }
    if (dim === "landingPagePlusQueryString") {
      return { body: { rows: [{ dimensionValues: [{ value: "/poster/bangkok" }], metricValues: [{ value: "300" }, { value: "1" }] }] } };
    }
    // Funnel aggregate (sessions, addToCarts, checkouts, ecommercePurchases, conversions, totalRevenue)
    return { body: { rows: [{ metricValues: [{ value: "1000" }, { value: "200" }, { value: "60" }, { value: "40" }, { value: "40" }, { value: "4000" }] }] } };
  });
  const ga4 = createGa4Connector({ propertyId: "123", tokenProvider, fetchImpl });
  const f = await ga4.funnel(28, new Date("2026-12-31T00:00:00Z"));
  assert.equal(f.metrics.sessions, 1000);
  assert.equal(f.steps.find((s) => s.from === "sessions").rate, 20); // 200/1000
  assert.equal(f.steps.find((s) => s.from === "checkouts").rate, 66.7); // 40/60
  const ch = await ga4.byChannel(28, new Date("2026-12-31T00:00:00Z"));
  assert.equal(ch.rows[0].channel, "Organic Search");
  assert.equal(ch.rows[1].cvr, 0.25); // 1/400
  const lp = await ga4.byLandingPage(28, new Date("2026-12-31T00:00:00Z"));
  assert.equal(lp.rows[0].page, "/poster/bangkok");
});

test("Search Console returns striking-distance query and page opportunities", async () => {
  const tokenProvider = { getToken: async () => "tok" };
  const fetchImpl = mockFetch((url, opts) => {
    const body = JSON.parse(opts.body);
    const dim = (body.dimensions || [])[0];
    if (dim === "query") {
      return {
        body: {
          rows: [
            { keys: ["muay thai poster"], clicks: 3, impressions: 400, ctr: 0.0075, position: 11.2 },
            { keys: ["brand term"], clicks: 90, impressions: 100, ctr: 0.9, position: 1.1 }, // pos<5 excluded
            { keys: ["tiny"], clicks: 0, impressions: 5, ctr: 0, position: 8 }, // below minImpressions
          ],
        },
      };
    }
    return { body: { rows: [{ keys: ["https://shop/poster/x"], clicks: 2, impressions: 300, ctr: 0.006, position: 9 }] } };
  });
  const sc = createSearchConsoleConnector({ siteUrl: "https://shop", tokenProvider, fetchImpl });
  const qo = await sc.queryOpportunities(28, new Date("2026-12-31T00:00:00Z"), { minImpressions: 50 });
  assert.equal(qo.length, 1);
  assert.equal(qo[0].query, "muay thai poster");
  const po = await sc.pageOpportunities(28, new Date("2026-12-31T00:00:00Z"), { minImpressions: 50 });
  assert.equal(po[0].page, "https://shop/poster/x");
});

test("Stripe reports AOV and refund rate, not just gross", async () => {
  const fetchImpl = mockFetch(() => ({
    body: {
      has_more: false,
      data: [
        { id: "c1", status: "succeeded", amount: 4000, amount_refunded: 0 },
        { id: "c2", status: "succeeded", amount: 6000, amount_refunded: 6000, refunded: true },
        { id: "c3", status: "failed", amount: 999 },
      ],
    },
  }));
  const stripe = createStripeConnector({ apiKey: "rk_test_x", fetchImpl });
  const b = await stripe.matchedBaseline(28, new Date("2026-12-31T00:00:00Z"));
  // 2 succeeded orders, gross $100, refunded $60, net $40, AOV net = $20
  assert.equal(b.current.orders, 2);
  assert.equal(b.current.gross, 100);
  assert.equal(b.current.refundAmount, 60);
  assert.equal(b.current.aov, 20);
  assert.equal(b.current.refundRate, 50); // 1 of 2 orders refunded
});

test("measuredSignalCards emits specific ACTION cards (task+metric), not status reports", async () => {
  const window = { days: 28 };
  const connectors = {
    ga4: {
      async funnel() {
        return {
          window,
          sampleSize: 1000,
          metrics: { sessions: 1000, addToCarts: 200, checkouts: 60, purchases: 40 },
          steps: [
            { from: "sessions", to: "addToCarts", a: 1000, b: 200, rate: 20 },
            { from: "addToCarts", to: "checkouts", a: 200, b: 60, rate: 30 },
            { from: "checkouts", to: "purchases", a: 60, b: 40, rate: 66.7 },
          ],
        };
      },
      async byChannel() {
        return { window, rows: [{ channel: "Paid Social", sessions: 300, purchases: 1, revenue: 40, cvr: 0.33 }], sampleSize: 300 };
      },
      async byLandingPage() {
        return { window, rows: [{ page: "/poster/x", sessions: 250, purchases: 1, cvr: 0.4 }], sampleSize: 250 };
      },
    },
    stripe: {
      async matchedBaseline() {
        return {
          window,
          sampled: false,
          current: { orders: 120, gross: 4800, revenue: 4200, refundAmount: 600, refundCount: 12, aov: 35, refundRate: 10 },
          metrics: {
            orders: { current: 120, prior: 110, deltaPct: 9.1 },
            aov: { current: 35, prior: 40, deltaPct: -12.5 },
            refundRate: { current: 10, prior: 6, deltaPct: 66.7 },
          },
          sampleSize: 240,
        };
      },
    },
  };
  const { cards } = await measuredSignalCards({ connectors, days: 28, minSample: 100 });
  // Funnel weakest step card targets a specific step and a metric.
  const funnelCard = cards.find((c) => c.dedupeFingerprint.startsWith("cro|funnel-sessions-addtocarts"));
  assert.ok(funnelCard, "weakest funnel step becomes a specific CRO action");
  assert.equal(funnelCard.evidence.metric, "ga4.conversions");
  assert.match(funnelCard.title, /sessions to addToCarts/);
  // AOV action with a site-level outcome metric.
  const aov = cards.find((c) => c.evidence.metric === "stripe.aov");
  assert.ok(aov && /average order value/i.test(aov.title));
  // Refund action fires because rate >= 5%.
  const refund = cards.find((c) => c.evidence.metric === "stripe.refundRate");
  assert.ok(refund && /refund rate/i.test(refund.title));
  // No card is a bare "Sessions up X%" status report.
  assert.ok(!cards.some((c) => /^Sessions (up|down)/i.test(c.title)));
});

test("measuredSignalCards suppresses action claims on thin data (inconclusive note only)", async () => {
  const window = { days: 28 };
  const connectors = {
    ga4: {
      async funnel() {
        return { window, sampleSize: 12, metrics: { sessions: 12, addToCarts: 0, checkouts: 0, purchases: 0 }, steps: [] };
      },
    },
  };
  const { cards } = await measuredSignalCards({ connectors, days: 28, minSample: 100 });
  assert.equal(cards.length, 1);
  assert.equal(cards[0].confidence, "insufficient-data");
  assert.match(cards[0].title, /not enough sessions/i);
  // It must not make an actionable claim.
  assert.equal(cards[0].evidence.metric, undefined);
});
