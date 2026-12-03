/**
 * SEO smoke check for a running shop: robots.txt, sitemap.xml, per-page title,
 * description, canonical and share tags, stable image URLs, real 404s and the
 * checkout noindex. Pages to check are read from the sitemap, so new posters
 * are covered without editing this file.
 *
 * Run: node scripts/seo-smoke.mjs [baseUrl]        (default http://localhost:3000)
 *      node scripts/seo-smoke.mjs https://muaythairingcards.com
 *
 * Canonicals and sitemap entries must always name the production origin, even
 * when the build is served from localhost. Exits 1 if any check fails.
 */

const SITE_URL = "https://muaythairingcards.com";
const HOME_TITLE = "Vintage Muay Thai Posters & Wall Art | Ring Cards";
const POSTER_TITLE_SUFFIX = " – Vintage Muay Thai Poster | Ring Cards";

const baseUrl = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
let failures = 0;

function check(name, ok, detail = "") {
  if (!ok) failures += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
}

const get = (path, options = {}) => fetch(`${baseUrl}${path}`, { redirect: "manual", ...options });

/** A production URL's path, so it can be fetched from whichever host is under test. */
const pathOf = url => url.slice(SITE_URL.length) || "/";
const withoutTrailingSlash = url => url.replace(/\/$/, "");

const decode = text =>
  text
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");

/** Attributes of every <meta> and <link> tag in the page. */
function headTags(html) {
  return [...html.matchAll(/<(meta|link)\b([^>]*)>/g)].map(([, tag, raw]) => {
    const attrs = { tag };
    for (const [, key, value] of raw.matchAll(/([\w:-]+)="([^"]*)"/g)) attrs[key] = decode(value);
    return attrs;
  });
}

function readPage(html) {
  const tags = headTags(html);
  const meta = key => tags.find(tag => tag.name === key || tag.property === key)?.content;
  return {
    title: decode(html.match(/<title>([^<]*)<\/title>/)?.[1] ?? ""),
    description: meta("description"),
    robots: meta("robots"),
    canonical: tags.find(tag => tag.tag === "link" && tag.rel === "canonical")?.href,
    meta,
    h1Count: (html.match(/<h1[\s>]/g) ?? []).length,
  };
}

async function checkImage(label, url) {
  if (!url?.startsWith(`${SITE_URL}/`)) {
    check(`${label} is on ${SITE_URL}`, false, String(url));
    return;
  }
  const response = await get(pathOf(url));
  const type = response.headers.get("content-type") ?? "";
  check(`${label} loads`, response.status === 200 && type.startsWith("image/"), `${response.status} ${pathOf(url)}`);
}

async function checkIndexablePage(url, isExpectedTitle) {
  const path = pathOf(url);
  const response = await get(path);
  check(`${path} returns 200`, response.status === 200, String(response.status));
  if (response.status !== 200) return;
  const page = readPage(await response.text());

  check(`${path} title`, isExpectedTitle(page.title), page.title);
  check(`${path} description`, (page.description ?? "").length >= 50, `${(page.description ?? "").length} chars`);
  check(
    `${path} canonical`,
    withoutTrailingSlash(page.canonical ?? "") === withoutTrailingSlash(url),
    String(page.canonical),
  );
  check(
    `${path} og:url`,
    withoutTrailingSlash(page.meta("og:url") ?? "") === withoutTrailingSlash(url),
    String(page.meta("og:url")),
  );
  check(`${path} og:title matches title`, page.meta("og:title") === page.title, String(page.meta("og:title")));
  check(`${path} og:description`, page.meta("og:description") === page.description);
  check(`${path} og:site_name`, page.meta("og:site_name") === "Ring Cards", String(page.meta("og:site_name")));
  check(`${path} twitter:card`, page.meta("twitter:card") === "summary_large_image", String(page.meta("twitter:card")));
  check(`${path} twitter:image`, Boolean(page.meta("twitter:image")), String(page.meta("twitter:image")));
  check(`${path} is indexable`, !/noindex/i.test(page.robots ?? ""), page.robots ?? "");
  check(`${path} has one h1`, page.h1Count === 1, `${page.h1Count} found`);
  await checkImage(`${path} og:image`, page.meta("og:image"));
}

console.log(`SEO smoke: ${baseUrl}\n`);

// robots.txt
const robots = await get("/robots.txt");
const robotsText = robots.status === 200 ? await robots.text() : "";
check("/robots.txt returns 200", robots.status === 200, String(robots.status));
check("/robots.txt names the sitemap", robotsText.includes(`Sitemap: ${SITE_URL}/sitemap.xml`));
check("/robots.txt does not block the site", !/^Disallow:\s*\/\s*$/im.test(robotsText));
check("/robots.txt blocks /api/", /^Disallow:\s*\/api\/\s*$/im.test(robotsText));

// sitemap.xml
const sitemap = await get("/sitemap.xml");
const sitemapXml = sitemap.status === 200 ? await sitemap.text() : "";
const pageUrls = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => decode(match[1]));
const imageUrls = [...sitemapXml.matchAll(/<image:loc>([^<]+)<\/image:loc>/g)].map(match => decode(match[1]));
const posterUrls = pageUrls.filter(url => pathOf(url).startsWith("/poster/"));
check("/sitemap.xml returns 200", sitemap.status === 200, String(sitemap.status));
check(
  "/sitemap.xml lists only production URLs",
  pageUrls.length > 0 && pageUrls.every(url => url === SITE_URL || url.startsWith(`${SITE_URL}/`)),
  `${pageUrls.length} URLs`,
);
check("/sitemap.xml lists the home page", pageUrls.some(url => withoutTrailingSlash(url) === SITE_URL));
check("/sitemap.xml lists poster pages", posterUrls.length > 0, `${posterUrls.length} posters`);
check("/sitemap.xml has an image for every poster", imageUrls.length === posterUrls.length, `${imageUrls.length} images`);
check("/sitemap.xml leaves out checkout", !pageUrls.some(url => pathOf(url).startsWith("/checkout")));

// Pages in the sitemap
for (const url of pageUrls) {
  const isHome = withoutTrailingSlash(url) === SITE_URL;
  await checkIndexablePage(url, title =>
    isHome ? title === HOME_TITLE : title.endsWith(POSTER_TITLE_SUFFIX) && title.length > POSTER_TITLE_SUFFIX.length,
  );
}
for (const url of imageUrls) await checkImage("sitemap image", url);

// Unknown poster is a real 404
const missing = await get("/poster/not-a-real-poster");
check("/poster/not-a-real-poster returns 404", missing.status === 404, String(missing.status));

// Checkout stays out of the index
for (const path of ["/checkout", "/checkout/confirmation"]) {
  const response = await get(path);
  const page = readPage(response.status === 200 ? await response.text() : "");
  check(`${path} is noindex`, response.status === 200 && /noindex/i.test(page.robots ?? ""), `${response.status} ${page.robots ?? ""}`);
}

// Production only: www must redirect to the apex host
if (baseUrl === SITE_URL) {
  const www = await fetch(SITE_URL.replace("://", "://www."), { redirect: "manual" });
  const location = www.headers.get("location") ?? "";
  check(
    "www redirects to the apex host",
    [301, 308].includes(www.status) && withoutTrailingSlash(location) === SITE_URL,
    `${www.status} ${location}`,
  );
}

console.log(`\n${failures === 0 ? "All checks passed." : `${failures} check(s) failed.`}`);
process.exit(failures === 0 ? 0 : 1);
