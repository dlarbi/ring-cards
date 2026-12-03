import { CONTACT_EMAIL, COUNTRIES, CURRENCY, unitShipping } from "@/data/checkout";
import { finishFor, frameFor, posterPath, sizeFor, type Poster } from "@/data/posters";
import { SITE_ALTERNATE_NAME, SITE_LOGO, SITE_NAME, SITE_URL, absoluteUrl } from "@/data/site";
import { VARIANTS, variantLabel, variantPath, variantPrice, variantSku, type Variant } from "@/data/variants";

const SCHEMA = "https://schema.org";
const ORGANIZATION_ID = `${SITE_URL}/#organization`;
const PRICE_CURRENCY = CURRENCY.toUpperCase();

/** Who runs the shop and what the site is called. Rendered once, in the root layout. */
export function siteJsonLd() {
  return {
    "@context": SCHEMA,
    "@graph": [
      {
        "@type": "Organization",
        "@id": ORGANIZATION_ID,
        name: SITE_NAME,
        url: SITE_URL,
        logo: absoluteUrl(SITE_LOGO),
        email: CONTACT_EMAIL,
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        name: SITE_NAME,
        alternateName: SITE_ALTERNATE_NAME,
        url: SITE_URL,
        publisher: { "@id": ORGANIZATION_ID },
      },
    ],
  };
}

/** Shipping cost as charged at checkout: one rate per print size, to every country the shop ships to. */
function shippingDetails(variant: Variant) {
  return {
    "@type": "OfferShippingDetails",
    shippingRate: { "@type": "MonetaryAmount", value: unitShipping(variant.sizeId), currency: PRICE_CURRENCY },
    shippingDestination: COUNTRIES.map(country => ({ "@type": "DefinedRegion", addressCountry: country.value })),
  };
}

function variantProduct(poster: Poster, variant: Variant) {
  const size = sizeFor(variant.sizeId);
  const finish = finishFor(variant.finishId);
  const frame = frameFor(variant.frameId);
  return {
    "@type": "Product",
    sku: variantSku(poster, variant),
    name: `${poster.title} – ${variantLabel(variant)}`,
    description: poster.blurb,
    image: absoluteUrl(poster.imagePath),
    size: `${size.label} (${size.metric})`,
    material: `${finish.label} – ${finish.description}`,
    additionalProperty: { "@type": "PropertyValue", name: "Framing", value: `${frame.label} – ${frame.description}` },
    offers: {
      "@type": "Offer",
      url: absoluteUrl(variantPath(poster, variant)),
      price: variantPrice(variant).toFixed(2),
      priceCurrency: PRICE_CURRENCY,
      itemCondition: `${SCHEMA}/NewCondition`,
      seller: { "@id": ORGANIZATION_ID },
      shippingDetails: shippingDetails(variant),
    },
  };
}

/**
 * One poster and every variant it is sold in, plus its place in the site.
 * Holds only what the catalog and checkout state: no ratings, reviews, stock levels,
 * return terms or delivery times.
 */
export function posterJsonLd(poster: Poster) {
  const url = absoluteUrl(posterPath(poster));
  return {
    "@context": SCHEMA,
    "@graph": [
      {
        "@type": "ProductGroup",
        "@id": `${url}#product`,
        name: poster.title,
        description: poster.blurb,
        url,
        image: absoluteUrl(poster.imagePath),
        brand: { "@type": "Brand", name: SITE_NAME },
        productGroupID: poster.id,
        variesBy: [`${SCHEMA}/size`, `${SCHEMA}/material`],
        hasVariant: VARIANTS.map(variant => variantProduct(poster, variant)),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
          { "@type": "ListItem", position: 2, name: poster.title, item: url },
        ],
      },
    ],
  };
}
