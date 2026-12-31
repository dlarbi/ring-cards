import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import {
  extractMetaDescription,
  fetchRenderedPages,
  journeyRoutes,
  renderedContextForPrompt,
  stripHtml,
  summarizePage,
} from "../lib/render.mjs";

test("extractMetaDescription reads name=description or og:description, decoded", () => {
  assert.equal(
    extractMetaDescription('<head><meta name="description" content="Hand-printed fight covers &amp; prints"></head>'),
    "Hand-printed fight covers & prints",
  );
  assert.equal(
    extractMetaDescription('<meta property="og:description" content="Fallback OG copy">'),
    "Fallback OG copy",
  );
  assert.equal(extractMetaDescription("<head><title>No meta here</title></head>"), "");
});

test("journeyRoutes samples a representative path from the context pack", () => {
  const routes = journeyRoutes({
    routes: ["/", "/products", "/checkout", "/giveaway"],
    collections: ["muay-thai-gifts"],
    catalog: { coverIds: ["bangkok-1992"] },
  });
  assert.ok(routes.includes("/"));
  assert.ok(routes.includes("/collections/muay-thai-gifts"));
  assert.ok(routes.includes("/poster/bangkok-1992"));
  assert.ok(routes.length <= 6);
});

test("stripHtml removes scripts/styles and decodes entities", () => {
  const text = stripHtml("<style>a{}</style><script>x()</script><h1>Fight &amp; Co</h1><p>$40 poster</p>");
  assert.match(text, /Fight & Co/);
  assert.doesNotMatch(text, /x\(\)/);
});

test("summarizePage extracts title, headings and price tokens", () => {
  const html = "<title>Posters</title><h1>Shop</h1><h2>Gifts</h2><p>Only $40.00 today</p>";
  const s = summarizePage("/", 200, html);
  assert.equal(s.title, "Posters");
  assert.deepEqual(s.h1, ["Shop"]);
  assert.ok(s.prices.includes("$40.00"));
  assert.equal(s.ok, true);
});

test("fetchRenderedPages fetches sequentially from a running shop and never throws per-route", async () => {
  const server = createServer((req, res) => {
    if (req.url === "/boom") {
      res.writeHead(500).end("error");
      return;
    }
    res.writeHead(200, { "content-type": "text/html" });
    res.end(`<title>Page ${req.url}</title><h1>Heading ${req.url}</h1><p>Body for ${req.url} $20</p>`);
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const rendered = await fetchRenderedPages({ baseUrl: base, routes: ["/", "/boom"], pauseMs: 0 });
    assert.equal(rendered.available, true);
    assert.equal(rendered.pages.length, 2);
    assert.equal(rendered.pages[0].ok, true);
    assert.match(rendered.pages[0].title, /Page \//);
    const prompt = renderedContextForPrompt(rendered);
    assert.match(prompt, /PAGE \//);
  } finally {
    server.close();
  }
});

test("fetchRenderedPages is disabled (no network) when baseUrl is absent", async () => {
  const rendered = await fetchRenderedPages({ baseUrl: "", routes: ["/"] });
  assert.equal(rendered.available, false);
  assert.equal(renderedContextForPrompt(rendered), "");
});
