/**
 * SEO smoke check for a running shop: robots.txt, sitemap.xml, per-page title,
 * description, canonical and share tags, structured data (JSON-LD), every
 * variant landing page and its print-price Add to bag label, the Google and Pinterest product feeds,
 * the returns policy, stable image URLs, real 404s and the checkout noindex.
 * Pages to check are read from the sitemap and variants from each poster's
 * structured data, so new posters, sizes and prices are covered without editing
 * this file.
 *
 * Run: node scripts/seo-smoke.mjs [baseUrl] [--sampled] [--max-requests=N]
 *      (baseUrl defaults to http://localhost:3000)
 *
 * Two modes, chosen by the host:
 *  - full: every page, image and variant landing page. Local builds only
 *    (localhost, 127.0.0.1).
 *  - sampled: every other host, production included. The production server is
 *    small, so this mode checks a fixed sample, sends one request at a time with
 *    a pause in between, and never sends more than 35 requests: it stops rather
 *    than go over, and it stops if the host is slow to answer. There is no way to
 *    run the full mode against production. See .cursor/rules/smoke-request-limit.mdc.
 *    `--sampled` runs this mode against a local build; `--max-requests=N` lowers
 *    the limit.
 *
 * Canonicals and sitemap entries must always name the production origin, even
 * when the build is served from localhost. Exits 1 if any check fails and 2 if
 * the run was stopped.
 */

const SITE_URL = "https://muaythairingcards.com";
const HOME_TITLE = "Vintage-Inspired Muay Thai Posters & Wall Art | Ring Cards";
const POSTER_TITLE_SUFFIX = " – Vintage-Inspired Muay Thai Poster | Ring Cards";
const SITE_TITLE_SUFFIX = " | Ring Cards";
const RETURNS_URL = `${SITE_URL}/returns`;
const PINTEREST_DOMAIN_VERIFY = "9974fd4ef0a0ed6f44087412990e898c";
const HANDLING_MAX_DAYS = 2;
const TRANSIT_MAX_DAYS = 5;
const DELIVERY_MAX_DAYS = HANDLING_MAX_DAYS + TRANSIT_MAX_DAYS;
if (DELIVERY_MAX_DAYS !== 7) {
  console.error(`Handling plus transit must stay 7 days (handling ${HANDLING_MAX_DAYS} + transit ${TRANSIT_MAX_DAYS}).`);
  process.exit(2);
}
const FEEDS = { "/feeds/google.xml": "in_stock", "/feeds/pinterest.xml": "in stock" };

/** The most requests one run may send to a host that is not a local build. */
const SAMPLED_REQUEST_LIMIT = 35;
const REQUEST_TIMEOUT_MS = 20_000;

const args = process.argv.slice(2);
const flags = args.filter(arg => arg.startsWith("--"));
const unknownFlag = flags.find(flag => flag !== "--sampled" && !/^--max-requests=\d+$/.test(flag));
if (unknownFlag) {
  console.error(`Unknown option ${unknownFlag}. Usage: node scripts/seo-smoke.mjs [baseUrl] [--sampled] [--max-requests=N]`);
  process.exit(2);
}
const baseUrl = (args.find(arg => !arg.startsWith("--")) ?? "http://localhost:3000").replace(/\/$/, "");
const isLocal = ["localhost", "127.0.0.1", "[::1]"].includes(new URL(baseUrl).hostname);
const isSampled = !isLocal || flags.includes("--sampled");
const requestedLimit = Number(flags.find(flag => flag.startsWith("--max-requests="))?.split("=")[1] ?? Infinity);

/**
 * What one run may do. Sampled mode plans for at most 34 requests (robots 1, sitemap 1,
 * other pages 3, posters 5, images 7, variants 5, feeds 2, 404s 3, checkout 2, www 1,
 * the returns page 1, the gallery page 1, Phase 2 pages 1, Phase 4 pages 1), one under
 * the hard limit of 35. A page or image is asked for once however many checks read it,
 * so a new check on something already loaded costs nothing. Every image check, the
 * gallery's included, shares the seven images.
 */
const LIMITS = isSampled
  ? {
      requests: Math.min(SAMPLED_REQUEST_LIMIT, requestedLimit),
      pauseMs: 500,
      slowMs: 8_000,
      otherPages: 3,
      posters: 5,
      images: 7,
      variants: 5,
      phase2Pages: 1,
      phase4Pages: 1,
    }
  : {
      requests: requestedLimit,
      pauseMs: 0,
      slowMs: Infinity,
      otherPages: Infinity,
      posters: Infinity,
      images: Infinity,
      variants: Infinity,
      phase2Pages: Infinity,
      phase4Pages: Infinity,
    };

let failures = 0;
let requestCount = 0;

function check(name, ok, detail = "") {
  if (!ok) failures += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
}

const requestSummary = () =>
  isSampled
    ? `Requests sent: ${requestCount} of ${LIMITS.requests} allowed (sampled mode).`
    : `Requests sent: ${requestCount} (full mode, local build).`;

/** Ends the run without sending anything further. */
function stop(reason) {
  console.log(`\nSTOPPED  ${reason}`);
  console.log(requestSummary());
  process.exit(2);
}

/** The only place a request is sent from: counted, limited, one at a time, never following redirects. */
async function request(url) {
  if (requestCount >= LIMITS.requests) stop(`The limit of ${LIMITS.requests} requests is reached; not sending another.`);
  if (requestCount > 0 && LIMITS.pauseMs > 0) await new Promise(resolve => setTimeout(resolve, LIMITS.pauseMs));
  requestCount += 1;
  const started = Date.now();
  let response;
  try {
    response = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  } catch (error) {
    stop(`${url} did not answer (${error.name}).`);
  }
  const elapsed = Date.now() - started;
  if (elapsed > LIMITS.slowMs) stop(`${url} took ${elapsed} ms to answer; the host is struggling, so the run ends here.`);
  return response;
}

const get = path => request(`${baseUrl}${path}`);

/** Every page and feed this run has loaded, by path. A later check reads the copy; nothing is asked for twice. */
const loaded = new Map();

async function load(path) {
  if (!loaded.has(path)) {
    const response = await get(path);
    const type = response.headers.get("content-type") ?? "";
    let text = "";
    if (response.status === 200) text = await response.text();
    else await response.body?.cancel();
    loaded.set(path, { status: response.status, type, text });
  }
  return loaded.get(path);
}

/** At most `max` items, spread evenly over the list and always the same ones. */
function sample(list, max) {
  if (list.length <= max) return list;
  return Array.from({ length: max }, (_, index) => list[Math.floor((index * list.length) / max)]);
}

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

/** Each image is requested once, however many pages name it. */
const imageResults = new Map();

async function checkImage(label, url) {
  if (!url?.startsWith(`${SITE_URL}/`)) {
    check(`${label} is on ${SITE_URL}`, false, String(url));
    return;
  }
  if (!imageResults.has(url)) {
    if (imageResults.size >= LIMITS.images) {
      console.log(`SKIP  ${label}  (${LIMITS.images} images already checked this run)`);
      return;
    }
    const response = await get(pathOf(url));
    imageResults.set(url, { status: response.status, type: response.headers.get("content-type") ?? "" });
    await response.body?.cancel();
  }
  const { status, type } = imageResults.get(url);
  check(`${label} loads`, status === 200 && type.startsWith("image/"), `${status} ${pathOf(url)}`);
}

async function checkIndexablePage(url, isExpectedTitle) {
  const path = pathOf(url);
  const response = await load(path);
  check(`${path} returns 200`, response.status === 200, String(response.status));
  if (response.status !== 200) return;
  const page = readPage(response.text);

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
  check(
    `${path} Pinterest website claim tag`,
    page.meta("p:domain_verify") === PINTEREST_DOMAIN_VERIFY,
    String(page.meta("p:domain_verify")),
  );
  if (organization?.logo) logoUrls.add(organization.logo);
}

/** Variant offers found on poster pages, checked against their landing pages afterwards. */
const variantOffers = [];
const logoUrls = new Set();

const imageList = image => (Array.isArray(image) ? image : image ? [image] : []);

/**
 * Gallery hero matches the selected frame: framed photo for framed, flat cover for unframed.
 * The other main shot sits behind thumbnails with empty alt text.
 * `lead` is "framed" or "cover".
 */
function showsFrameMatchedHero(page, lead) {
  const coverUrl = imageList(ofType(page, "ProductGroup")[0]?.image)[1] ?? "";
  const coverName = coverUrl.split("/").pop()?.replace(/\.jpg$/, "");
  if (!coverName) return false;
  if (!page.html.includes('aria-label="Product photos"')) return false;
  const images = page.html.match(/<img\b[^>]*>/g) ?? [];
  const framed = images.filter(image => image.includes("poster in a black wood frame"));
  const covers = images.filter(image => image.includes(coverName));
  if (lead === "framed") {
    return (
      framed.some(image => !/\balt=""/.test(image)) &&
      covers.length > 0 &&
      covers.every(image => /\balt=""/.test(image))
    );
  }
  // Cover lead: cover has a real alt; framed alt text is absent (framed shot is thumbs-only with alt="").
  return (
    covers.some(image => !/\balt=""/.test(image)) &&
    !framed.some(image => !/\balt=""/.test(image))
  );
}

/** Catalog variant URLs end in `-framed` or `-unframed`. */
function frameIdFromVariantUrl(url) {
  const path = pathOf(url);
  if (/-framed$/.test(path)) return "framed";
  if (/-unframed$/.test(path)) return "unframed";
  return null;
}

function checkPosterData(path, url, page) {
  const group = ofType(page, "ProductGroup")[0];
  const variants = group?.hasVariant ?? [];
  const breadcrumb = ofType(page, "BreadcrumbList")[0]?.itemListElement ?? [];
  const posterId = path.split("/")[2];
  const images = imageList(group?.image);
  const framedImage = `${SITE_URL}/posters/framed/${posterId}.jpg`;
  check(`${path} ProductGroup`, group?.productGroupID === posterId && group?.url === url, String(group?.productGroupID));
  check(`${path} ProductGroup brand`, group?.brand?.name === "Ring Cards", String(group?.brand?.name));
  check(`${path} ProductGroup image leads with the framed photo`, images[0] === framedImage, String(images[0]));
  check(
    `${path} ProductGroup adds the stable cover URL`,
    /^https:\/\/muaythairingcards\.com\/posters\/[\w-]+\.jpg$/.test(images[1] ?? ""),
    String(images[1]),
  );
  // Generic poster URL defaults to unframed, so the gallery leads with the flat cover.
  check(
    `${path} shows the cover alone for default unframed, with the rest of the image set behind thumbnails`,
    showsFrameMatchedHero(page, "cover"),
  );
  check(`${path} has variants`, variants.length > 0, `${variants.length} variants`);
  check(
    `${path} every variant has sku, name, image, size, price in USD and a landing URL`,
    variants.every(variant => {
      const variantImages = imageList(variant.image);
      const frameId = frameIdFromVariantUrl(variant.offers?.url ?? "");
      const leadImage = frameId === "framed" ? framedImage : images[1];
      const secondImage = frameId === "framed" ? images[1] : framedImage;
      return (
        variant.sku &&
        variant.name &&
        variant.size &&
        frameId &&
        variantImages[0] === leadImage &&
        variantImages[1] === secondImage &&
        Number(variant.offers?.price) > 0 &&
        variant.offers?.priceCurrency === "USD" &&
        variant.offers?.url?.startsWith(`${url}/`)
      );
    }),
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
      const details = variant.offers?.shippingDetails;
      const blocks = Array.isArray(details) ? details : details ? [details] : [];
      return (
        blocks.length > 0 &&
        blocks.every(shipping => {
          const destination = shipping?.shippingDestination;
          const destinations = Array.isArray(destination) ? destination : destination ? [destination] : [];
          return (
            Number(shipping?.shippingRate?.value) >= 0 &&
            shipping?.shippingRate?.currency === "USD" &&
            destinations.length > 0
          );
        })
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
      const details = variant.offers?.shippingDetails;
      const blocks = Array.isArray(details) ? details : details ? [details] : [];
      return blocks.every(block => {
        const delivery = block?.deliveryTime;
        return isUpTo(delivery?.handlingTime, HANDLING_MAX_DAYS) && isUpTo(delivery?.transitTime, TRANSIT_MAX_DAYS);
      });
    }),
  );
  check(
    `${path} breadcrumb ends on this page`,
    breadcrumb.length === 2 && breadcrumb[0].item === SITE_URL && breadcrumb[1].item === url,
    `${breadcrumb.length} items`,
  );
  for (const variant of variants) {
    const frameId = frameIdFromVariantUrl(variant.offers.url);
    variantOffers.push({
      posterUrl: url,
      sku: variant.sku,
      url: variant.offers.url,
      // Print-only: feeds, JSON-LD, and PDP Add to bag all use this (shipping is separate copy).
      price: variant.offers.price,
      // Gallery + variant JSON-LD lead with the SKU frame (cover for unframed, framed photo for framed).
      frameId,
      framedImage,
      flatImage: images[1],
    });
  }
}

/** Variant landing: loads, canonical to poster, print price on Add to bag, gallery hero matches frame. */
async function checkVariantPage(offer) {
  const path = pathOf(offer.url);
  const response = await load(path);
  if (response.status !== 200) return `${path} returned ${response.status}`;
  const page = readPage(response.text);
  if (page.canonical !== offer.posterUrl) return `${path} canonical is ${page.canonical}`;
  if (/noindex/i.test(page.robots ?? "")) return `${path} is noindex`;
  if (!offer.price || !page.html.includes(`Add to bag · $${offer.price}<`)) {
    return `${path} does not show print price $${offer.price ?? "?"}`;
  }
  const lead = offer.frameId === "framed" ? "framed" : "cover";
  if (!showsFrameMatchedHero(page, lead)) {
    return `${path} does not show the ${lead === "framed" ? "framed photo" : "cover"} alone for ${offer.frameId}, with the rest of the image set behind thumbnails`;
  }
  const own = ofType(page, "ProductGroup")[0]?.hasVariant?.find(variant => variant.offers?.url === offer.url);
  if (own?.offers?.price !== offer.price) return `${path} markup price is ${own?.offers?.price}, expected ${offer.price}`;
  return null;
}

console.log(`SEO smoke: ${baseUrl}`);
console.log(
  isSampled
    ? `Sampled mode: at most ${LIMITS.requests} requests, one at a time, ${LIMITS.pauseMs} ms apart.\n`
    : "Full mode (local build): every page, image and variant.\n",
);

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
const posterImageUrls = imageUrls.filter(url => pathOf(url).startsWith("/posters/"));
const galleryImageUrls = imageUrls.filter(url => pathOf(url).startsWith("/gallery/"));
check(
  "/sitemap.xml has an image for every poster",
  posterImageUrls.length === posterUrls.length,
  `${posterImageUrls.length} poster images`,
);
check(
  "/sitemap.xml lists gallery images",
  galleryImageUrls.length === 4,
  `${galleryImageUrls.length} gallery images`,
);
check("/sitemap.xml leaves out checkout", !pageUrls.some(url => pathOf(url).startsWith("/checkout")));

// Pages in the sitemap
const otherUrls = pageUrls.filter(url => !posterUrls.includes(url));
/** One new catalog poster kept inside the five-poster sample so regression reuses it (no extra request). */
const NEW_POSTER_SAMPLE_PATH = "/poster/sangmanee-phetsuphan";
const newPosterSampleUrl = `${SITE_URL}${NEW_POSTER_SAMPLE_PATH}`;
let checkedPosterUrls = sample(posterUrls, LIMITS.posters);
if (isSampled && posterUrls.includes(newPosterSampleUrl) && !checkedPosterUrls.includes(newPosterSampleUrl)) {
  checkedPosterUrls = [...checkedPosterUrls.slice(0, -1), newPosterSampleUrl];
}
const checkedPageUrls = [...sample(otherUrls, LIMITS.otherPages), ...checkedPosterUrls];
const allPostersChecked = checkedPosterUrls.length === posterUrls.length;
if (checkedPageUrls.length < pageUrls.length) {
  console.log(`NOTE  checking ${checkedPageUrls.length} of ${pageUrls.length} sitemap pages`);
}
for (const url of checkedPageUrls) {
  const isHome = withoutTrailingSlash(url) === SITE_URL;
  const isPoster = pathOf(url).startsWith("/poster/");
  await checkIndexablePage(url, title => {
    if (isHome) return title === HOME_TITLE;
    const suffix = isPoster ? POSTER_TITLE_SUFFIX : SITE_TITLE_SUFFIX;
    return title.endsWith(suffix) && title.length > suffix.length;
  });
}
for (const url of sample(imageUrls, LIMITS.posters)) await checkImage("sitemap image", url);

for (const url of logoUrls) await checkImage("Organization logo", url);

// Variant landing pages named in the structured data
const variantProblems = [];
const checkedOffers = sample(variantOffers, LIMITS.variants);
for (const offer of checkedOffers) {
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
  `${checkedOffers.length} of ${variantOffers.length} variant pages load, canonical to their poster, show the print price on Add to bag and show the frame-matched gallery hero`,
  checkedOffers.length > 0 && variantProblems.length === 0,
  variantProblems.slice(0, 5).join("; "),
);

// Returns page
check("/sitemap.xml lists the returns page", pageUrls.includes(RETURNS_URL));
check("/sitemap.xml lists the gallery page", pageUrls.includes(`${SITE_URL}/gallery`));

// Products index + Phase 2 offer landers (also appear as feed offer-* items below)
const OFFER_LANDER_PATHS = [
  "/offers/13x19-classic",
  "/offers/13x19-classic-wall-mount",
  "/offers/13x19-premium-framed",
  "/offers/three-classic",
];
check("/sitemap.xml lists the products page", pageUrls.includes(`${SITE_URL}/products`));
check(
  "/sitemap.xml lists every offer lander",
  OFFER_LANDER_PATHS.every(path => pageUrls.includes(`${SITE_URL}${path}`)),
  OFFER_LANDER_PATHS.filter(path => !pageUrls.includes(`${SITE_URL}${path}`)).join(", "),
);

// Product feeds: catalog variants plus Phase 2 offer landers
const OFFER_FEED_IDS = [
  "offer-13x19-classic",
  "offer-13x19-classic-wall-mount",
  "offer-13x19-premium-framed",
  "offer-three-classic",
];
const OFFER_FEED_PRICES = {
  "offer-13x19-classic": "23.99",
  "offer-13x19-classic-wall-mount": "35.99",
  "offer-13x19-premium-framed": "59.99",
  "offer-three-classic": "56.00",
};
const field = (item, name) => decode(item.match(new RegExp(`<${name}>([^<]*)</${name}>`))?.[1] ?? "");
const feedTitleOk = title =>
  title.startsWith("Muay Thai poster") &&
  !title.includes("Vintage-Inspired Muay Thai Poster") &&
  !title.includes("Muay Thai Poster") &&
  title.split("Muay Thai poster").length === 2;
const offersBySku = new Map(variantOffers.map(offer => [offer.sku, offer]));
for (const [path, availability] of Object.entries(FEEDS)) {
  const response = await load(path);
  const { type, text: xml } = response;
  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(match => match[1]);
  check(`${path} returns XML`, response.status === 200 && type.includes("xml"), `${response.status} ${type}`);
  const ids = new Set(items.map(item => field(item, "g:id")));
  const catalogItems = items.filter(item => !field(item, "g:id").startsWith("offer-"));
  const offerItems = items.filter(item => field(item, "g:id").startsWith("offer-"));
  if (allPostersChecked) {
    check(
      `${path} has one item per catalog variant plus offer landers`,
      catalogItems.length === variantOffers.length && offerItems.length === OFFER_FEED_IDS.length,
      `${catalogItems.length} catalog + ${offerItems.length} offers`,
    );
  } else {
    check(
      `${path} has an item for every variant of the checked posters`,
      variantOffers.length > 0 && variantOffers.every(offer => ids.has(offer.sku)),
      `${items.length} items`,
    );
  }
  check(
    `${path} lists the four offer landers`,
    OFFER_FEED_IDS.every(id => ids.has(id)),
    OFFER_FEED_IDS.filter(id => !ids.has(id)).join(", "),
  );
  check(`${path} item ids are unique`, ids.size === items.length);
  const problems = [];
  for (const item of items) {
    const id = field(item, "g:id");
    const shippingBlock = item.match(/<g:shipping>([\s\S]*?)<\/g:shipping>/)?.[1] ?? "";
    const shipping = field(shippingBlock, "g:country") === "US" ? field(shippingBlock, "g:price").match(/^([\d.]+) USD$/)?.[1] : undefined;
    if (id.startsWith("offer-")) {
      const expectedPrice = OFFER_FEED_PRICES[id];
      const linkPath = pathOf(field(item, "link"));
      if (!expectedPrice) problems.push(`${id}: unexpected offer id`);
      else if (field(item, "g:price") !== `${expectedPrice} USD`) problems.push(`${id}: price ${field(item, "g:price")}`);
      else if (!linkPath.startsWith("/offers/")) problems.push(`${id}: link ${field(item, "link")}`);
      else if (field(item, "g:canonical_link") !== `${SITE_URL}/products`) problems.push(`${id}: canonical_link`);
      else if (field(item, "g:item_group_id") !== "offer-landers") problems.push(`${id}: item_group_id`);
      else if (field(item, "g:availability") !== availability) problems.push(`${id}: availability ${field(item, "g:availability")}`);
      else if (!feedTitleOk(field(item, "title"))) problems.push(`${id}: title`);
      else if (field(item, "description").length < 50) problems.push(`${id}: description`);
      else if (field(item, "g:brand") !== "Ring Cards" || field(item, "g:condition") !== "new") problems.push(`${id}: brand or condition`);
      else if (!(Number(shipping) >= 0) || shipping === undefined) problems.push(`${id}: shipping`);
      else if (field(shippingBlock, "g:max_handling_time") !== String(HANDLING_MAX_DAYS)) problems.push(`${id}: max_handling_time`);
      else if (field(shippingBlock, "g:max_transit_time") !== String(TRANSIT_MAX_DAYS)) problems.push(`${id}: max_transit_time`);
      else if (/min_(handling|transit)_time/.test(item)) problems.push(`${id}: states a minimum time`);
      continue;
    }
    const offer = offersBySku.get(id);
    if (!offer) {
      // An item of a poster this run did not open cannot be compared with anything.
      if (allPostersChecked || checkedPosterUrls.includes(field(item, "g:canonical_link"))) problems.push(`${id}: not a known SKU`);
    } else if (field(item, "link") !== offer.url) problems.push(`${id}: link ${field(item, "link")}`);
    else if (field(item, "g:canonical_link") !== offer.posterUrl) problems.push(`${id}: canonical_link`);
    else if (field(item, "g:price") !== `${offer.price} USD`) problems.push(`${id}: price ${field(item, "g:price")}`);
    else if (field(item, "g:item_group_id") !== pathOf(offer.posterUrl).split("/")[2]) problems.push(`${id}: item_group_id`);
    else if (
      field(item, "g:image_link") !==
      (id.endsWith("-framed") ? offer.framedImage : offer.flatImage)
    )
      problems.push(`${id}: image_link ${field(item, "g:image_link")}`);
    // First extra is the other main shot (framed ↔ flat). Do not require sitemap
    // image:loc membership: framed photos are often omitted from the sitemap.
    else if (
      field(item, "g:additional_image_link") !==
      (id.endsWith("-framed") ? offer.flatImage : offer.framedImage)
    )
      problems.push(`${id}: additional_image_link ${field(item, "g:additional_image_link")}`);
    else if (field(item, "g:availability") !== availability) problems.push(`${id}: availability ${field(item, "g:availability")}`);
    else if (!feedTitleOk(field(item, "title"))) problems.push(`${id}: title`);
    else if (field(item, "description").length < 50) problems.push(`${id}: description`);
    else if (field(item, "g:brand") !== "Ring Cards" || field(item, "g:condition") !== "new") problems.push(`${id}: brand or condition`);
    else if (!(Number(shipping) >= 0) || shipping === undefined) problems.push(`${id}: shipping`);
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
const firstVariantKey = variantOffers.length > 0 ? variantOffers[0].url.split("/").pop() : "s13x19-classic-unframed";
for (const path of [
  "/poster/not-a-real-poster",
  `${firstPosterPath}/not-a-real-variant`,
  `/poster/not-a-real-poster/${firstVariantKey}`,
]) {
  const response = await get(path);
  check(`${path} returns 404`, response.status === 404, String(response.status));
}

// Retired Knee Strike: permanent redirect to gifts. Local full mode only so sampled
// production stays at the 34-request plan.
if (!isSampled) {
  for (const path of ["/poster/ring-hit-94", "/poster/ring-hit-94/a3-classic-unframed"]) {
    const response = await get(path);
    const location = response.headers.get("location") ?? "";
    const locationPath = withoutTrailingSlash(
      location.startsWith("http") ? pathOf(location) : location,
    );
    check(
      `${path} permanently redirects to gifts`,
      [301, 308].includes(response.status) && locationPath === "/collections/muay-thai-gifts",
      `${response.status} ${location}`,
    );
  }
  for (const [path, expected] of [
    ["/poster/kickline-91", "/poster/ring-shot-94"],
    ["/poster/kickline-91/a4-classic-unframed", "/poster/ring-shot-94/a4-classic-unframed"],
    ["/poster/kickline-91/a3-classic-unframed", "/poster/ring-shot-94/a3-classic-unframed"],
  ]) {
    const response = await get(path);
    const location = response.headers.get("location") ?? "";
    const locationPath = withoutTrailingSlash(
      location.startsWith("http") ? pathOf(location) : location,
    );
    check(
      `${path} permanently redirects to Isan High Kick`,
      [301, 308].includes(response.status) && locationPath === expected,
      `${response.status} ${location}`,
    );
  }
}

// Checkout stays out of the index
for (const path of ["/checkout", "/checkout/confirmation"]) {
  const response = await load(path);
  const page = readPage(response.text);
  check(`${path} is noindex`, response.status === 200 && /noindex/i.test(page.robots ?? ""), `${response.status} ${page.robots ?? ""}`);
}

// Production only: www must redirect to the apex host
if (baseUrl === SITE_URL) {
  const www = await request(SITE_URL.replace("://", "://www."));
  const location = www.headers.get("location") ?? "";
  check(
    "www redirects to the apex host",
    [301, 308].includes(www.status) && withoutTrailingSlash(location) === SITE_URL,
    `${www.status} ${location}`,
  );
}

/**
 * Phase 2 and Phase 4 routes. Sampled mode still opens at most LIMITS.phase2Pages of the
 * ones the sitemap sample has not already loaded, so new journal URLs get coverage without
 * raising the production request cap.
 */
const PHASE2_PATHS = [
  "/products",
  "/collections/framed-muay-thai-posters",
  "/collections/muay-thai-gym-wall-art",
  "/collections/muay-thai-gifts",
  "/gym-owners",
  "/journal",
  "/journal/choosing-poster-size-for-your-wall",
  "/journal/framed-or-unframed-muay-thai-posters",
  "/journal/thai-fight-magazine-cover-look",
  "/journal/muay-thai-poster-buying-checklist",
  "/journal/original-thai-fight-magazines-or-new-prints",
];

/** Phase 4 collection pages. Sampled production opens one; full local mode opens both. */
const PHASE4_PATHS = [
  "/collections/muay-thai-gifts-for-coaches",
  "/collections/muay-thai-gifts-by-budget",
  "/collections/muay-thai-office-decor",
  "/collections/muay-thai-home-gym-posters",
];

/**
 * Core URLs that must keep returning 200. Shared paths are reused from earlier
 * loads (feeds, gallery, home). Sampled production keeps exactly one new poster
 * here (`NEW_POSTER_SAMPLE_PATH`), already forced into the five-poster sitemap
 * sample above, so it costs no extra request. Full local mode still opens every
 * poster via the unlimited poster sample; kickwave-91 and ring-shot-94 are covered
 * there without raising the production cap.
 */
const REGRESSION_PATHS = [
  "/",
  "/returns",
  "/feeds/google.xml",
  "/feeds/pinterest.xml",
  "/gallery",
  NEW_POSTER_SAMPLE_PATH,
];

const isVariantPath = path => /^\/poster\/[^/]+\/[^/]+$/.test(path);

// A local build has loaded every one of these by now, so this costs it nothing. Production has
// loaded most; of the rest it opens the pages and leaves the variants to the variant sample above.
console.log("\nRegression: core URLs still return 200");
for (const path of REGRESSION_PATHS) {
  if (isSampled && isVariantPath(path) && !loaded.has(path)) {
    console.log(`SKIP  ${path} regression  (sampled: ${checkedOffers.length} other variant pages were opened)`);
    continue;
  }
  const response = await load(path);
  check(`${path} regression`, response.status === 200, String(response.status));
}

// Production reads the Phase 2 pages the sitemap sample already loaded and opens one of the others.
console.log("\nPhase 2 URLs");
const phase2NotLoaded = PHASE2_PATHS.filter(path => !loaded.has(path));
const phase2Opened = sample(phase2NotLoaded, LIMITS.phase2Pages);
let phase2Checked = 0;
for (const path of PHASE2_PATHS) {
  if (!loaded.has(path) && !phase2Opened.includes(path)) {
    console.log(`SKIP  ${path}  (sampled: not opened this run)`);
    continue;
  }
  const response = await load(path);
  if (response.status === 404 && !pageUrls.includes(`${SITE_URL}${path}`)) {
    console.log(`SKIP  ${path}  (not in this build)`);
    continue;
  }
  phase2Checked += 1;
  check(`${path} returns 200`, response.status === 200, String(response.status));
  if (response.status !== 200) continue;
  const page = readPage(response.text);
  if (path.startsWith("/collections/") || path.startsWith("/journal")) {
    check(`${path} has no em dash`, !page.html.includes("\u2014"));
  }
  if (path.startsWith("/collections/")) check(`${path} ItemList JSON-LD`, ofType(page, "ItemList").length > 0);
  else if (path.startsWith("/journal/")) check(`${path} Article JSON-LD`, ofType(page, "Article").length > 0);
  else if (path === "/journal") check(`${path} has one h1`, page.h1Count === 1);
}

// Phase 4: one sampled production request (swapped from a Phase 2 slot); both pages in full local mode.
console.log("\nPhase 4 URLs");
const phase4NotLoaded = PHASE4_PATHS.filter(path => !loaded.has(path));
const phase4Opened = sample(phase4NotLoaded, LIMITS.phase4Pages);
let phase4Checked = 0;
for (const path of PHASE4_PATHS) {
  if (!loaded.has(path) && !phase4Opened.includes(path)) {
    console.log(`SKIP  ${path}  (sampled: not opened this run)`);
    continue;
  }
  const response = await load(path);
  if (response.status === 404 && !pageUrls.includes(`${SITE_URL}${path}`)) {
    console.log(`SKIP  ${path}  (not in this build)`);
    continue;
  }
  phase4Checked += 1;
  check(`${path} returns 200`, response.status === 200, String(response.status));
  if (response.status !== 200) continue;
  const page = readPage(response.text);
  const itemList = ofType(page, "ItemList")[0];
  check(`${path} ItemList JSON-LD`, Boolean(itemList));
  check(`${path} has one h1`, page.h1Count === 1);
  check(`${path} BreadcrumbList JSON-LD`, ofType(page, "BreadcrumbList").length > 0);
  if (!isSampled && itemList) {
    const tileCount = (page.html.match(/view print/g) ?? []).length;
    check(
      `${path} ItemList count matches tiles`,
      itemList.numberOfItems === tileCount,
      `${itemList.numberOfItems} items, ${tileCount} tiles`,
    );
    check(
      `${path} has no em dash, rating, or review copy`,
      !/[—]|rating|review/i.test(decode(page.html).replace(/<!-- -->/g, "")),
    );
    if (path === "/collections/muay-thai-gifts-by-budget") {
      check(`${path} lists under $50`, /Under \$50/.test(page.html));
      check(`${path} lists under $100`, /Under \$100/.test(page.html));
      // A4 unframed free + cut unframed prices put six options under $50 delivered.
      check(`${path} under-$50 group is non-empty`, /6 options stay under this total/.test(page.html));
    }
    if (path === "/collections/muay-thai-office-decor") {
      check(`${path} ItemList has four covers`, Number(itemList?.numberOfItems) === 4, String(itemList?.numberOfItems));
    }
    if (path === "/collections/muay-thai-home-gym-posters") {
      check(`${path} ItemList has seven covers`, Number(itemList?.numberOfItems) === 7, String(itemList?.numberOfItems));
    }
  }
}
check(
  "Phase 4 pages are in the sitemap",
  PHASE4_PATHS.every(path => pageUrls.includes(`${SITE_URL}${path}`)) || isSampled,
  PHASE4_PATHS.filter(path => !pageUrls.includes(`${SITE_URL}${path}`)).join(", "),
);
if (isSampled) {
  check(
    "sitemap lists both Phase 4 URLs",
    PHASE4_PATHS.every(path => pageUrls.includes(`${SITE_URL}${path}`)),
    PHASE4_PATHS.filter(path => !pageUrls.includes(`${SITE_URL}${path}`)).join(", "),
  );
}

console.log("\nGallery");
const galleryResponse = await load("/gallery");
check("/gallery returns 200", galleryResponse.status === 200, String(galleryResponse.status));
if (galleryResponse.status === 200) {
  const page = readPage(galleryResponse.text);
  check("/gallery has one h1", page.h1Count === 1);
  check("/gallery WebPage JSON-LD", ofType(page, "WebPage").length > 0);
  check("/gallery ImageObject JSON-LD", ofType(page, "ImageObject").length >= 4);
  // A local build loads all four. Production reads the ones its sitemap image sample loaded.
  for (const imagePath of [
    "/gallery/boxing-1974-wall-v2.jpg",
    "/gallery/boxing-1974-wall.jpg",
    "/gallery/boxing-1974-wrap-v2.jpg",
    "/gallery/boxing-1974-wrap.jpg",
    "/gallery/six-four-1993-wall-v2.jpg",
    "/gallery/six-four-1993-wall.jpg",
    "/gallery/six-four-1993-wrap-v2.jpg",
    "/gallery/six-four-1993-wrap.jpg",
  ]) {
    await checkImage(imagePath, `${SITE_URL}${imagePath}`);
  }
}
check(
  "Phase 2 spot-check ran",
  isSampled || phase2Checked === PHASE2_PATHS.length,
  `checked ${phase2Checked} of ${PHASE2_PATHS.length}${isSampled ? " (sampled)" : ""}`,
);
check(
  "Phase 4 spot-check ran",
  isSampled || phase4Checked === PHASE4_PATHS.length,
  `checked ${phase4Checked} of ${PHASE4_PATHS.length}${isSampled ? " (sampled)" : ""}`,
);

const posterUrlSet = new Set(posterUrls.map(url => withoutTrailingSlash(url)));
check(
  "/sitemap.xml still lists every poster from before",
  checkedPosterUrls.every(url => posterUrlSet.has(withoutTrailingSlash(url))),
  `${posterUrls.length} posters in sitemap`,
);

console.log(`\n${failures === 0 ? "All checks passed." : `${failures} check(s) failed.`}`);
console.log(requestSummary());
process.exit(failures === 0 ? 0 : 1);
