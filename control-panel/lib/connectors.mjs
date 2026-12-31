import { createGoogleTokenProvider } from "./oauth.mjs";

/**
 * Read-only analytics connectors built on the standard library (native fetch),
 * no SDK and no dependencies. Each connector:
 *   - reads aggregate data only (no per-user rows, no PII),
 *   - supports a matched baseline: a current window vs the prior equal window,
 *   - has a test() that reports whether the credential actually works,
 *   - takes an injectable fetchImpl so tests never hit the network.
 * Nothing runs at import or server startup; callers invoke methods explicitly.
 */

const GA4_SCOPE = "https://www.googleapis.com/auth/analytics.readonly";
const SC_SCOPE = "https://www.googleapis.com/auth/webmasters.readonly";

/** YYYY-MM-DD in UTC. */
export function ymd(date) {
  return date.toISOString().slice(0, 10);
}

/**
 * Matched windows: the current `days`-long window ending yesterday (today is
 * usually partial), and the prior equal-length window immediately before it.
 */
export function matchedWindows(days = 28, now = new Date()) {
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  end.setUTCDate(end.getUTCDate() - 1); // yesterday
  const curStart = new Date(end);
  curStart.setUTCDate(curStart.getUTCDate() - (days - 1));
  const priorEnd = new Date(curStart);
  priorEnd.setUTCDate(priorEnd.getUTCDate() - 1);
  const priorStart = new Date(priorEnd);
  priorStart.setUTCDate(priorStart.getUTCDate() - (days - 1));
  return {
    days,
    current: { startDate: ymd(curStart), endDate: ymd(end) },
    prior: { startDate: ymd(priorStart), endDate: ymd(priorEnd) },
  };
}

export function deltaPct(current, prior) {
  if (prior === 0) return current === 0 ? 0 : null; // null = undefined baseline (no prior)
  return Number((((current - prior) / prior) * 100).toFixed(1));
}

async function readJson(res) {
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(`Non-JSON response (HTTP ${res.status}).`);
  }
  if (!res.ok) {
    const detail = json?.error?.message || json?.error || `HTTP ${res.status}`;
    throw new Error(typeof detail === "string" ? detail : JSON.stringify(detail));
  }
  return json;
}

/* ---------------- GA4 Data API ---------------- */

/** Standard GA4 metric names used across the funnel. All valid even when zero,
 * so a non-ecommerce property returns 0s rather than an error. */
const GA4_FUNNEL_METRICS = ["sessions", "addToCarts", "checkouts", "ecommercePurchases", "conversions", "totalRevenue"];

export function createGa4Connector({ propertyId, tokenProvider, fetchImpl = fetch }) {
  const base = `https://analyticsdata.googleapis.com/v1beta/properties/${propertyId}:runReport`;

  async function runReportRaw({ range, metrics, dimensions = [], limit = 1, orderByMetric = null }) {
    const token = await tokenProvider.getToken(GA4_SCOPE);
    const body = {
      dateRanges: [{ startDate: range.startDate, endDate: range.endDate }],
      metrics: metrics.map((name) => ({ name })),
      limit: String(limit),
    };
    if (dimensions.length) body.dimensions = dimensions.map((name) => ({ name }));
    if (orderByMetric) body.orderBys = [{ metric: { metricName: orderByMetric }, desc: true }];
    const res = await fetchImpl(base, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    return readJson(res);
  }

  /** Aggregate single-row read (no dimensions, no PII). */
  async function runReport(range) {
    const json = await runReportRaw({ range, metrics: ["sessions", "conversions", "totalRevenue"] });
    const row = json.rows?.[0]?.metricValues || [];
    return {
      sessions: Number(row[0]?.value || 0),
      conversions: Number(row[1]?.value || 0),
      revenue: Number(row[2]?.value || 0),
    };
  }

  function metricRow(json, names) {
    const row = json.rows?.[0]?.metricValues || [];
    const out = {};
    names.forEach((n, i) => (out[n] = Number(row[i]?.value || 0)));
    return out;
  }

  return {
    id: "ga4",
    async test() {
      const token = await tokenProvider.getToken(GA4_SCOPE);
      const res = await fetchImpl(base, {
        method: "POST",
        headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
        body: JSON.stringify({ dateRanges: [{ startDate: "7daysAgo", endDate: "yesterday" }], metrics: [{ name: "sessions" }] }),
      });
      await readJson(res);
      return { ok: true, detail: `GA4 property ${propertyId} reachable.` };
    },
    async matchedBaseline(days = 28, now = new Date()) {
      const w = matchedWindows(days, now);
      const [current, prior] = await Promise.all([runReport(w.current), runReport(w.prior)]);
      const metrics = {};
      for (const key of ["sessions", "conversions", "revenue"]) {
        metrics[key] = { current: current[key], prior: prior[key], deltaPct: deltaPct(current[key], prior[key]) };
      }
      return { source: "ga4", window: w, metrics, sampleSize: current.sessions + prior.sessions };
    },

    /**
     * Aggregate purchase funnel for the current window: sessions -> add to cart
     * -> checkout -> purchase, with the step-to-step rates. No dimensions, no
     * PII. Lets the engine point at the specific weakest step, not a vanity total.
     */
    async funnel(days = 28, now = new Date()) {
      const w = matchedWindows(days, now);
      const json = await runReportRaw({ range: w.current, metrics: GA4_FUNNEL_METRICS });
      const m = metricRow(json, GA4_FUNNEL_METRICS);
      const purchases = m.ecommercePurchases || m.conversions;
      const steps = [
        { from: "sessions", to: "addToCarts", a: m.sessions, b: m.addToCarts },
        { from: "addToCarts", to: "checkouts", a: m.addToCarts, b: m.checkouts },
        { from: "checkouts", to: "purchases", a: m.checkouts, b: purchases },
      ].map((s) => ({ ...s, rate: s.a > 0 ? Number(((s.b / s.a) * 100).toFixed(1)) : null }));
      return {
        source: "ga4",
        window: w,
        metrics: { ...m, purchases },
        steps,
        sampleSize: m.sessions,
      };
    },

    /** Sessions/purchases/revenue by acquisition channel for the current window. */
    async byChannel(days = 28, now = new Date(), limit = 10) {
      const w = matchedWindows(days, now);
      const json = await runReportRaw({
        range: w.current,
        dimensions: ["sessionDefaultChannelGroup"],
        metrics: ["sessions", "ecommercePurchases", "totalRevenue"],
        limit,
        orderByMetric: "sessions",
      });
      const rows = (json.rows || []).map((r) => {
        const sessions = Number(r.metricValues?.[0]?.value || 0);
        const purchases = Number(r.metricValues?.[1]?.value || 0);
        const revenue = Number(r.metricValues?.[2]?.value || 0);
        return { channel: r.dimensionValues?.[0]?.value || "(unknown)", sessions, purchases, revenue, cvr: sessions > 0 ? Number(((purchases / sessions) * 100).toFixed(2)) : 0 };
      });
      return { source: "ga4", window: w, rows, sampleSize: rows.reduce((n, r) => n + r.sessions, 0) };
    },

    /** Sessions/purchases by landing page for the current window. */
    async byLandingPage(days = 28, now = new Date(), limit = 15) {
      const w = matchedWindows(days, now);
      const json = await runReportRaw({
        range: w.current,
        dimensions: ["landingPagePlusQueryString"],
        metrics: ["sessions", "ecommercePurchases"],
        limit,
        orderByMetric: "sessions",
      });
      const rows = (json.rows || []).map((r) => {
        const sessions = Number(r.metricValues?.[0]?.value || 0);
        const purchases = Number(r.metricValues?.[1]?.value || 0);
        return { page: r.dimensionValues?.[0]?.value || "(not set)", sessions, purchases, cvr: sessions > 0 ? Number(((purchases / sessions) * 100).toFixed(2)) : 0 };
      });
      return { source: "ga4", window: w, rows, sampleSize: rows.reduce((n, r) => n + r.sessions, 0) };
    },
  };
}

/* ---------------- Search Console ---------------- */

export function createSearchConsoleConnector({ siteUrl, tokenProvider, fetchImpl = fetch }) {
  const endpoint = `https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`;

  async function query(range, { dimensions = [], rowLimit = 1 } = {}) {
    const token = await tokenProvider.getToken(SC_SCOPE);
    const res = await fetchImpl(endpoint, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({ startDate: range.startDate, endDate: range.endDate, dimensions, rowLimit }),
    });
    return readJson(res);
  }

  function totals(json) {
    const r = json.rows?.[0] || {};
    return {
      clicks: Number(r.clicks || 0),
      impressions: Number(r.impressions || 0),
      ctr: Number(r.ctr || 0),
      position: Number(r.position || 0),
    };
  }

  return {
    id: "search-console",
    async test() {
      await query({ startDate: "2020-01-01", endDate: ymd(new Date()) }, { rowLimit: 1 });
      return { ok: true, detail: `Search Console site ${siteUrl} reachable.` };
    },
    async matchedBaseline(days = 28, now = new Date()) {
      const w = matchedWindows(days, now);
      const [cur, pri] = await Promise.all([query(w.current), query(w.prior)]);
      const current = totals(cur);
      const prior = totals(pri);
      const metrics = {};
      for (const key of ["clicks", "impressions", "ctr", "position"]) {
        metrics[key] = { current: current[key], prior: prior[key], deltaPct: deltaPct(current[key], prior[key]) };
      }
      return { source: "search-console", window: w, metrics, sampleSize: current.clicks + prior.clicks };
    },
    /** Non-PII aggregate: top search queries by clicks for the current window. */
    async topQueries(days = 28, now = new Date(), limit = 10) {
      const w = matchedWindows(days, now);
      const json = await query(w.current, { dimensions: ["query"], rowLimit: limit });
      return (json.rows || []).map((r) => ({
        query: r.keys?.[0] || "",
        clicks: Number(r.clicks || 0),
        impressions: Number(r.impressions || 0),
        ctr: Number(r.ctr || 0),
        position: Number(r.position || 0),
      }));
    },

    /**
     * Striking-distance query opportunities: ranking on page 1-2 (position 5-20)
     * with real impressions but low CTR, where a copy/content/internal-link push
     * can win clicks that already exist. Aggregate query strings only, no PII.
     */
    async queryOpportunities(days = 28, now = new Date(), { rowLimit = 100, minImpressions = 50, topN = 8 } = {}) {
      const w = matchedWindows(days, now);
      const json = await query(w.current, { dimensions: ["query"], rowLimit });
      return (json.rows || [])
        .map((r) => ({
          query: r.keys?.[0] || "",
          clicks: Number(r.clicks || 0),
          impressions: Number(r.impressions || 0),
          ctr: Number(r.ctr || 0),
          position: Number(r.position || 0),
        }))
        .filter((r) => r.impressions >= minImpressions && r.position >= 5 && r.position <= 20)
        .sort((a, b) => b.impressions - a.impressions)
        .slice(0, topN);
    },

    /** Pages with impressions but weak position/CTR: where to strengthen a page. */
    async pageOpportunities(days = 28, now = new Date(), { rowLimit = 100, minImpressions = 50, topN = 8 } = {}) {
      const w = matchedWindows(days, now);
      const json = await query(w.current, { dimensions: ["page"], rowLimit });
      return (json.rows || [])
        .map((r) => ({
          page: r.keys?.[0] || "",
          clicks: Number(r.clicks || 0),
          impressions: Number(r.impressions || 0),
          ctr: Number(r.ctr || 0),
          position: Number(r.position || 0),
        }))
        .filter((r) => r.impressions >= minImpressions && r.position >= 5)
        .sort((a, b) => b.impressions - a.impressions)
        .slice(0, topN);
    },
  };
}

/* ---------------- Stripe ---------------- */

export function createStripeConnector({ apiKey, fetchImpl = fetch, maxPages = 5 }) {
  const authHeader = "Basic " + Buffer.from(`${apiKey}:`).toString("base64");

  async function listCharges(range) {
    // Aggregate succeeded charges in the window. Reads amount/created/status/
    // refund fields only; never customer identity fields. Bounded by maxPages.
    let url = `https://api.stripe.com/v1/charges?limit=100&created[gte]=${range.gte}&created[lt]=${range.lt}`;
    let orders = 0; // succeeded charges, whether or not later refunded
    let gross = 0; // gross captured, in cents
    let refundAmount = 0; // amount refunded, in cents
    let refundCount = 0; // succeeded charges with any refund
    let pages = 0;
    let truncated = false;
    for (;;) {
      const res = await fetchImpl(url, { headers: { authorization: authHeader } });
      const json = await readJson(res);
      for (const c of json.data || []) {
        if (c.status !== "succeeded") continue;
        orders += 1;
        gross += Number(c.amount || 0);
        const refunded = Number(c.amount_refunded || 0);
        if (refunded > 0 || c.refunded) {
          refundCount += 1;
          refundAmount += refunded;
        }
      }
      pages += 1;
      if (json.has_more && json.data?.length && pages < maxPages) {
        const last = json.data[json.data.length - 1].id;
        url = `https://api.stripe.com/v1/charges?limit=100&created[gte]=${range.gte}&created[lt]=${range.lt}&starting_after=${last}`;
      } else {
        truncated = Boolean(json.has_more) && pages >= maxPages;
        break;
      }
    }
    const net = gross - refundAmount;
    return {
      orders,
      gross: gross / 100,
      refundAmount: refundAmount / 100,
      refundCount,
      revenue: net / 100, // net of refunds, in dollars
      aov: orders > 0 ? Number((net / 100 / orders).toFixed(2)) : 0,
      refundRate: orders > 0 ? Number(((refundCount / orders) * 100).toFixed(1)) : 0,
      truncated,
    };
  }

  function epochWindows(days, now) {
    const w = matchedWindows(days, now);
    const toEpoch = (d) => Math.floor(Date.parse(`${d}T00:00:00Z`) / 1000);
    return {
      window: w,
      current: { gte: toEpoch(w.current.startDate), lt: toEpoch(w.current.endDate) + 86400 },
      prior: { gte: toEpoch(w.prior.startDate), lt: toEpoch(w.prior.endDate) + 86400 },
    };
  }

  return {
    id: "stripe",
    async test() {
      const res = await fetchImpl("https://api.stripe.com/v1/charges?limit=1", { headers: { authorization: authHeader } });
      await readJson(res);
      return { ok: true, detail: "Stripe read-only key reachable." };
    },
    async matchedBaseline(days = 28, now = new Date()) {
      const e = epochWindows(days, now);
      const [cur, pri] = await Promise.all([listCharges(e.current), listCharges(e.prior)]);
      const metric = (key) => ({ current: cur[key], prior: pri[key], deltaPct: deltaPct(cur[key], pri[key]) });
      return {
        source: "stripe",
        window: e.window,
        sampled: cur.truncated || pri.truncated,
        metrics: {
          orders: metric("orders"),
          revenue: metric("revenue"),
          gross: metric("gross"),
          aov: metric("aov"),
          refundAmount: metric("refundAmount"),
          refundRate: metric("refundRate"),
        },
        current: cur,
        prior: pri,
        sampleSize: cur.orders + pri.orders,
      };
    },
  };
}
