/**
 * Rendered-pages collector. Fetches the real HTML a visitor sees for a small
 * sample of journey routes from a running shop (SHOP_BASE_URL), strips it to
 * visible text plus a few structural signals, and returns a compact summary
 * for the model context. This is additive grounding on top of the source pack.
 *
 * It is opt-in: with no SHOP_BASE_URL the rendered layer is simply absent. It
 * fetches sequentially with a short pause and a small route cap, so pointing it
 * at production stays well within the smoke request limit. Tests run it against
 * a local fixture server, never production. No PII: these are public pages.
 */

const DEFAULT_MAX_ROUTES = 6;
const MAX_TEXT_CHARS = 1200;

/** A representative journey sample derived from the context pack. */
export function journeyRoutes(pack, max = DEFAULT_MAX_ROUTES) {
  const routes = ["/"];
  if ((pack.routes || []).includes("/products")) routes.push("/products");
  const firstCollection = (pack.collections || [])[0];
  if (firstCollection) routes.push(`/collections/${firstCollection}`);
  const firstCover = (pack.catalog?.coverIds || [])[0];
  if (firstCover) routes.push(`/poster/${firstCover}`);
  if ((pack.routes || []).includes("/checkout")) routes.push("/checkout");
  if ((pack.routes || []).includes("/giveaway")) routes.push("/giveaway");
  return [...new Set(routes)].slice(0, max);
}

const ENTITIES = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&apos;": "'", "&nbsp;": " " };

export function stripHtml(html) {
  const noScript = String(html || "")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ");
  const text = noScript
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z#0-9]+;/gi, (m) => ENTITIES[m.toLowerCase()] ?? " ")
    .replace(/\s+/g, " ")
    .trim();
  return text;
}

function extractTag(html, tag) {
  const out = [];
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "gi");
  let m;
  while ((m = re.exec(html)) !== null) {
    const t = stripHtml(m[1]);
    if (t) out.push(t);
  }
  return out;
}

/** Content of <meta name="description"> (or og:description), decoded. */
export function extractMetaDescription(html) {
  const re = /<meta[^>]+>/gi;
  let m;
  while ((m = re.exec(String(html || ""))) !== null) {
    const tagText = m[0];
    if (/name\s*=\s*["']description["']/i.test(tagText) || /property\s*=\s*["']og:description["']/i.test(tagText)) {
      const c = tagText.match(/content\s*=\s*["']([\s\S]*?)["']/i);
      if (c) return stripHtml(c[1]);
    }
  }
  return "";
}

export function summarizePage(route, status, html) {
  const title = extractTag(html, "title")[0] || "";
  const h1 = extractTag(html, "h1");
  const h2 = extractTag(html, "h2").slice(0, 8);
  const metaDescription = extractMetaDescription(html);
  const text = stripHtml(html).slice(0, MAX_TEXT_CHARS);
  // Price-like tokens as a cheap signal of merchandising on the page.
  const prices = [...new Set((stripHtml(html).match(/\$\d[\d,.]*/g) || []).slice(0, 12))];
  return { route, status, ok: status >= 200 && status < 400, title, h1, h2, metaDescription, prices, text };
}

/**
 * Fetch and summarize the sample routes. Sequential with a pause; never throws
 * on a single bad route (records the error and continues).
 */
export async function fetchRenderedPages({ baseUrl, routes, fetchImpl = fetch, pauseMs = 250, sleep } = {}) {
  if (!baseUrl) return { available: false, pages: [], errors: [] };
  const wait = sleep || ((ms) => new Promise((r) => setTimeout(r, ms)));
  const pages = [];
  const errors = [];
  for (let i = 0; i < routes.length; i += 1) {
    const route = routes[i];
    const url = new URL(route, baseUrl).toString();
    try {
      const res = await fetchImpl(url, { headers: { accept: "text/html" } });
      const html = await res.text();
      pages.push(summarizePage(route, res.status, html));
    } catch (e) {
      errors.push(`${route}: ${e.message}`);
      pages.push({ route, status: 0, ok: false, title: "", h1: [], h2: [], prices: [], text: "" });
    }
    if (i < routes.length - 1 && pauseMs) await wait(pauseMs);
  }
  return { available: true, pages, errors, fetchedAt: new Date().toISOString() };
}

/** Compact, model-ready text block from rendered pages. */
export function renderedContextForPrompt(rendered) {
  if (!rendered?.available || !rendered.pages?.length) return "";
  return rendered.pages
    .filter((p) => p.ok && p.text)
    .map((p) => {
      const heads = [...p.h1, ...p.h2].slice(0, 6).join(" | ");
      return `PAGE ${p.route} :: ${p.title}\nHEADINGS: ${heads}\nPRICES: ${p.prices.join(", ")}\nTEXT: ${p.text}`;
    })
    .join("\n\n");
}
