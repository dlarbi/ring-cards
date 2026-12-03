/**
 * SEO smoke check for a running shop: robots.txt, sitemap.xml, per-page title,
 * description, canonical and share tags, structured data (JSON-LD), every
 * variant landing page and its price, the Google and Pinterest product feeds,
 * the returns policy, stable image URLs, real 404s and the checkout noindex. Pages to check are read from the sitemap and variants from
 * each poster's structured data, so new posters, sizes and prices are covered
 * without editing this file.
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
const SITE_TITLE_SUFFIX = " | Ring Cards";
const RETURNS_URL = `${SITE_URL}/returns`;
const HANDLING_MAX_DAYS = 5;
const TRANSIT_MAX_DAYS = 5;
const HAND_MADE_LINE = `making your piece by hand: allow up to ${HANDLING_MAX_DAYS} days to make it and up to ${TRANSIT_MAX_DAYS} days in transit`;
const FEEDS = { "/feeds/google.xml": "in_stock", "/feeds/pinterest.xml": "in stock" };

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

/** Every JSON-LD entity on the page, with `@graph` wrappers flattened. */
function jsonLd(html) {
  const entities = [];
  for (const [, body] of html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    try {
      const data = JSON.parse(body);
      entities.push(...(data["@graph"] ?? [data]));
    } catch {
      entities.push({ "@type": "Unparseable" });
    }
  }
  return entities;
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
    entities: jsonLd(html),
    html,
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
  checkSiteData(path, page);
  if (path.startsWith("/poster/")) checkPosterData(path, url, page);
}

const ofType = (page, type) => page.entities.filter(entity => entity["@type"] === type);

/** Organization and WebSite, expected on every page. */
function checkSiteData(path, page) {
  const organization = ofType(page, "Organization")[0];
  const website = ofType(page, "WebSite")[0];
  check(`${path} JSON-LD parses`, page.entities.length > 0 && ofType(page, "Unparseable").length === 0);
  check(
    `${path} Organization`,
    organization?.name === "Ring Cards" && organization?.url === SITE_URL,
    `${organization?.name} ${organization?.url}`,
  );
  check(`${path} WebSite`, website?.name === "Ring Cards" && website?.url === SITE_URL, `${website?.name} ${website?.url}`);
  check(`${path} has no ratings or reviews in markup`, !/"(aggregateRating|review)"/.test(JSON.stringify(page.entities)));
  const returns = organization?.hasMerchantReturnPolicy;
  check(
    `${path} return policy markup`,
    returns?.merchantReturnDays === 30 && returns?.merchantReturnLink === RETURNS_URL,
    `${returns?.merchantReturnDays} days, ${returns?.merchantReturnLink}`,
  );
  check(`${path} links to the returns page`, page.html.includes('href="/returns"'));
  if (organization?.logo) logoUrls.add(organization.logo);
}

/** Variant offers found on poster pages, checked against their landing pages afterwards. */
const variantOffers = [];
const logoUrls = new Set();

function checkPosterData(path, url, page) {
  const group = ofType(page, "ProductGroup")[0];
  const variants = group?.hasVariant ?? [];
  const breadcrumb = ofType(page, "BreadcrumbList")[0]?.itemListElement ?? [];
  check(`${path} ProductGroup`, group?.productGroupID === path.split("/")[2] && group?.url === url, String(group?.productGroupID));
  check(`${path} ProductGroup brand`, group?.brand?.name === "Ring Cards", String(group?.brand?.name));
  check(`${path} ProductGroup image is the stable cover URL`, /^https:\/\/muaythairingcards\.com\/posters\/[\w-]+\.jpg$/.test(group?.image ?? ""), String(group?.image));
  check(`${path} has variants`, variants.length > 0, `${variants.length} variants`);
  check(
    `${path} every variant has sku, name, image, size, price in USD and a landing URL`,
    variants.every(
      variant =>
        variant.sku &&
        variant.name &&
        variant.size &&
        variant.image === group.image &&
        Number(variant.offers?.price) > 0 &&
        variant.offers?.priceCurrency === "USD" &&
        variant.offers?.url?.startsWith(`${url}/`),
    ),
  );
  check(
    `${path} every variant is marked in stock and new`,
    variants.every(
      variant =>
        variant.offers?.availability === "https://schema.org/InStock" &&
        variant.offers?.itemCondition === "https://schema.org/NewCondition",
    ),
  );
  check(
    `${path} size and material tell every variant apart`,
    new Set(variants.map(variant => `${variant.size}|${variant.material}`)).size === variants.length,
  );
  check(
    `${path} every variant states shipping cost and destinations`,
    variants.every(variant => {
      const shipping = variant.offers?.shippingDetails;
      return (
        Number(shipping?.shippingRate?.value) > 0 &&
        shipping?.shippingRate?.currency === "USD" &&
        (shipping?.shippingDestination ?? []).length > 0
      );
    }),
  );
  const isUpTo = (time, maxDays) =>
    time?.maxValue === maxDays &&
    time?.unitCode === "DAY" &&
    Number.isInteger(time?.minValue) &&
    time.minValue >= 0 &&
    time.minValue <= maxDays;
  check(
    `${path} every variant states delivery time (up to ${HANDLING_MAX_DAYS} days handling, ${TRANSIT_MAX_DAYS} days transit)`,
    variants.every(variant => {
      const delivery = variant.offers?.shippingDetails?.deliveryTime;
      return isUpTo(delivery?.handlingTime, HANDLING_MAX_DAYS) && isUpTo(delivery?.transitTime, TRANSIT_MAX_DAYS);
    }),
  );
  check(
    `${path} says each piece is made by hand and how long to allow`,
    decode(page.html).replace(/<!-- -->/g, "").includes(HAND_MADE_LINE),
  );
  check(
    `${path} breadcrumb ends on this page`,
    breadcrumb.length === 2 && breadcrumb[0].item === SITE_URL && breadcrumb[1].item === url,
    `${breadcrumb.length} items`,
  );
  for (const variant of variants) variantOffers.push({ posterUrl: url, sku: variant.sku, url: variant.offers.url, price: variant.offers.price });
}

/** A variant landing page: loads, points its canonical at the poster page, and shows the advertised price. */
async function checkVariantPage(offer) {
  const path = pathOf(offer.url);
  const response = await get(path);
  if (response.status !== 200) return `${path} returned ${response.status}`;
  const page = readPage(await response.text());
  if (page.canonical !== offer.posterUrl) return `${path} canonical is ${page.canonical}`;
  if (/noindex/i.test(page.robots ?? "")) return `${path} is noindex`;
  if (!page.html.includes(`Add to bag — $${offer.price}<`)) return `${path} does not show $${offer.price}`;
  const own = ofType(page, "ProductGroup")[0]?.hasVariant?.find(variant => variant.offers?.url === offer.url);
  if (own?.offers?.price !== offer.price) return `${path} markup price is ${own?.offers?.price}, expected ${offer.price}`;
  return null;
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
  const isPoster = pathOf(url).startsWith("/poster/");
  await checkIndexablePage(url, title => {
    if (isHome) return title === HOME_TITLE;
    const suffix = isPoster ? POSTER_TITLE_SUFFIX : SITE_TITLE_SUFFIX;
    return title.endsWith(suffix) && title.length > suffix.length;
  });
}
for (const url of imageUrls) await checkImage("sitemap image", url);

for (const url of logoUrls) await checkImage("Organization logo", url);

// Variant landing pages named in the structured data
const variantProblems = [];
for (const offer of variantOffers) {
  const problem = await checkVariantPage(offer);
  if (problem) variantProblems.push(problem);
}
check("variant SKUs are unique", new Set(variantOffers.map(offer => offer.sku)).size === variantOffers.length);
check("variant landing URLs are unique", new Set(variantOffers.map(offer => offer.url)).size === variantOffers.length);
check(
  "variant pages are not in the sitemap",
  !variantOffers.some(offer => pageUrls.includes(offer.url)),
);
check(
  `all ${variantOffers.length} variant pages load, canonical to their poster and show the advertised price`,
  variantOffers.length > 0 && variantProblems.length === 0,
  variantProblems.slice(0, 5).join("; "),
);

// Returns page
check("/sitemap.xml lists the returns page", pageUrls.includes(RETURNS_URL));

// Product feeds: one item per variant, agreeing with the structured data and the landing pages
const field = (item, name) => decode(item.match(new RegExp(`<${name}>([^<]*)</${name}>`))?.[1] ?? "");
const offersBySku = new Map(variantOffers.map(offer => [offer.sku, offer]));
for (const [path, availability] of Object.entries(FEEDS)) {
  const response = await get(path);
  const type = response.headers.get("content-type") ?? "";
  const xml = response.status === 200 ? await response.text() : "";
  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(match => match[1]);
  check(`${path} returns XML`, response.status === 200 && type.includes("xml"), `${response.status} ${type}`);
  check(`${path} has one item per variant`, items.length > 0 && items.length === variantOffers.length, `${items.length} items`);
  check(`${path} item ids are unique`, new Set(items.map(item => field(item, "g:id"))).size === items.length);
  const problems = [];
  for (const item of items) {
    const id = field(item, "g:id");
    const offer = offersBySku.get(id);
    const shippingBlock = item.match(/<g:shipping>([\s\S]*?)<\/g:shipping>/)?.[1] ?? "";
    const shipping = field(shippingBlock, "g:country") === "US" ? field(shippingBlock, "g:price").match(/^([\d.]+) USD$/)?.[1] : undefined;
    if (!offer) problems.push(`${id}: not a known SKU`);
    else if (field(item, "link") !== offer.url) problems.push(`${id}: link ${field(item, "link")}`);
    else if (field(item, "g:canonical_link") !== offer.posterUrl) problems.push(`${id}: canonical_link`);
    else if (field(item, "g:price") !== `${offer.price} USD`) problems.push(`${id}: price ${field(item, "g:price")}`);
    else if (field(item, "g:item_group_id") !== pathOf(offer.posterUrl).split("/")[2]) problems.push(`${id}: item_group_id`);
    else if (!imageUrls.includes(field(item, "g:image_link"))) problems.push(`${id}: image_link ${field(item, "g:image_link")}`);
    else if (field(item, "g:availability") !== availability) problems.push(`${id}: availability ${field(item, "g:availability")}`);
    else if (!field(item, "title").includes("Vintage-Inspired Muay Thai Poster")) problems.push(`${id}: title`);
    else if (field(item, "description").length < 50) problems.push(`${id}: description`);
    else if (field(item, "g:brand") !== "Ring Cards" || field(item, "g:condition") !== "new") problems.push(`${id}: brand or condition`);
    else if (!(Number(shipping) > 0)) problems.push(`${id}: shipping`);
    else if (field(shippingBlock, "g:max_handling_time") !== String(HANDLING_MAX_DAYS)) problems.push(`${id}: max_handling_time`);
    else if (field(shippingBlock, "g:max_transit_time") !== String(TRANSIT_MAX_DAYS)) problems.push(`${id}: max_transit_time`);
    else if (/min_(handling|transit)_time/.test(item)) problems.push(`${id}: states a minimum time`);
  }
  check(
    `${path} items match the landing pages (link, price, group, image, availability, shipping, delivery time)`,
    items.length > 0 && problems.length === 0,
    problems.slice(0, 5).join("; "),
  );
  check(`${path} has no ratings or reviews`, !/rating|review/i.test(xml));
}

// Unknown posters and variants are real 404s
const firstPosterPath = posterUrls.length > 0 ? pathOf(posterUrls[0]) : "/poster/none";
const firstVariantKey = variantOffers.length > 0 ? variantOffers[0].url.split("/").pop() : "a3-classic-unframed";
for (const path of [
  "/poster/not-a-real-poster",
  `${firstPosterPath}/not-a-real-variant`,
  `/poster/not-a-real-poster/${firstVariantKey}`,
]) {
  const response = await get(path);
  check(`${path} returns 404`, response.status === 404, String(response.status));
}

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
