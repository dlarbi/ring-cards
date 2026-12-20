import { CONTACT_EMAIL, COUNTRIES, CURRENCY, unitShipping } from "@/data/checkout";
import { HANDLING_MAX_DAYS, RETURNS_PATH, RETURN_WINDOW_DAYS, TRANSIT_MAX_DAYS } from "@/data/policies";
import {
  collectionFor,
  collectionPosters,
  collectionPath,
  collectionTileHref,
  type Collection,
} from "@/data/collections";
import { GALLERY_ITEMS, GALLERY_PATH, galleryItemsForPoster } from "@/data/gallery";
import {
  JOURNAL_PATH,
  type JournalArticle,
  journalArticlePath,
} from "@/data/journal";
import { LANDERS, landerPath } from "@/data/landers";
import { productOfferCards, PRODUCTS_PATH } from "@/data/products";
import { frameFor, posterPath, type Poster } from "@/data/posters";
import {
  ABOUT_PATH,
  CONTACT_PATH,
  SHOP_CITY,
  SHOP_COUNTRY,
  SHOP_REGION_CODE,
} from "@/data/contact";
import { SITE_ALTERNATE_NAME, SITE_LOGO, SITE_NAME, SITE_URL, absoluteUrl } from "@/data/site";
import {
  VARIANTS,
  variantLabel,
  variantMaterial,
  variantPath,
  variantPrice,
  variantSize,
  variantSku,
  type Variant,
} from "@/data/variants";

const SCHEMA = "https://schema.org";
const ORGANIZATION_ID = `${SITE_URL}/#organization`;
const PRICE_CURRENCY = CURRENCY.toUpperCase();

/**
 * The returns page in the terms search engines read: 30 days from delivery, by mail;
 * the customer pays return shipping for a change of mind, nothing for a damaged or
 * wrong item, and there is no restocking fee.
 */
function returnPolicy() {
  return {
    "@type": "MerchantReturnPolicy",
    applicableCountry: COUNTRIES.map(country => country.value),
    returnPolicyCategory: `${SCHEMA}/MerchantReturnFiniteReturnWindow`,
    merchantReturnDays: RETURN_WINDOW_DAYS,
    merchantReturnLink: absoluteUrl(RETURNS_PATH),
    returnMethod: `${SCHEMA}/ReturnByMail`,
    returnFees: `${SCHEMA}/ReturnFeesCustomerResponsibility`,
    customerRemorseReturnFees: `${SCHEMA}/ReturnFeesCustomerResponsibility`,
    itemDefectReturnFees: `${SCHEMA}/FreeReturn`,
    restockingFee: { "@type": "MonetaryAmount", value: 0, currency: PRICE_CURRENCY },
  };
}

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
        address: {
          "@type": "PostalAddress",
          addressLocality: SHOP_CITY,
          addressRegion: SHOP_REGION_CODE,
          addressCountry: SHOP_COUNTRY,
        },
        hasMerchantReturnPolicy: returnPolicy(),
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

/**
 * A span of days that states only its upper limit. Search engines require a minimum too;
 * 0 is the lowest they accept and adds no promise, so the span reads "up to `maxDays` days".
 */
const upToDays = (maxDays: number) => ({
  "@type": "QuantitativeValue",
  minValue: 0,
  maxValue: maxDays,
  unitCode: "DAY",
});

/**
 * Shipping as charged per destination: only US A4 unframed is $0; Canada and other
 * sizes/frames use the catalog table. Each country gets its own OfferShippingDetails block.
 */
function shippingDetails(variant: Variant) {
  return COUNTRIES.map(country => ({
    "@type": "OfferShippingDetails",
    shippingRate: {
      "@type": "MonetaryAmount",
      value: unitShipping(variant.sizeId, variant.frameId, country.value),
      currency: PRICE_CURRENCY,
    },
    shippingDestination: { "@type": "DefinedRegion", addressCountry: country.value },
    deliveryTime: {
      "@type": "ShippingDeliveryTime",
      handlingTime: upToDays(HANDLING_MAX_DAYS),
      transitTime: upToDays(TRANSIT_MAX_DAYS),
    },
  }));
}

/** ProductGroup hero: framed lead, flat cover, then wall/mailer stills. */
function productImages(poster: Poster): string[] {
  return [
    absoluteUrl(poster.framedImagePath),
    absoluteUrl(poster.imagePath),
    ...galleryItemsForPoster(poster.id).map(item => absoluteUrl(item.imagePath)),
  ];
}

/**
 * Variant primary image must match the advertised frame (same rule as the Google feed):
 * framed photo for framed SKUs, flat cover for unframed.
 */
function variantImages(poster: Poster, variant: Variant): string[] {
  const framed = absoluteUrl(poster.framedImagePath);
  const flat = absoluteUrl(poster.imagePath);
  const gallery = galleryItemsForPoster(poster.id).map(item => absoluteUrl(item.imagePath));
  if (variant.frameId === "framed") {
    return [framed, flat, ...gallery];
  }
  return [flat, framed, ...gallery];
}

function variantProduct(poster: Poster, variant: Variant) {
  const frame = frameFor(variant.frameId);
  return {
    "@type": "Product",
    sku: variantSku(poster, variant),
    name: `${poster.title} – ${variantLabel(variant)}`,
    description: poster.description,
    image: variantImages(poster, variant),
    size: variantSize(variant),
    material: variantMaterial(variant),
    additionalProperty: { "@type": "PropertyValue", name: "Framing", value: `${frame.label} – ${frame.description}` },
    offers: {
      "@type": "Offer",
      url: absoluteUrl(variantPath(poster, variant)),
      price: variantPrice(variant).toFixed(2),
      priceCurrency: PRICE_CURRENCY,
      // Printed to order, so every variant can always be bought.
      availability: `${SCHEMA}/InStock`,
      itemCondition: `${SCHEMA}/NewCondition`,
      seller: { "@id": ORGANIZATION_ID },
      shippingDetails: shippingDetails(variant),
    },
  };
}

export function collectionJsonLd(collection: Collection) {
  const url = absoluteUrl(collectionPath(collection));
  const posters = collectionPosters(collection);
  const parent = collection.parentSlug ? collectionFor(collection.parentSlug) : undefined;

  const breadcrumb: Array<{ "@type": "ListItem"; position: number; name: string; item: string }> = [
    { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
  ];
  if (parent) {
    breadcrumb.push({
      "@type": "ListItem",
      position: 2,
      name: parent.h1,
      item: absoluteUrl(collectionPath(parent)),
    });
  }
  breadcrumb.push({
    "@type": "ListItem",
    position: breadcrumb.length + 1,
    name: collection.h1,
    item: url,
  });

  return {
    "@context": SCHEMA,
    "@graph": [
      {
        "@type": "ItemList",
        "@id": `${url}#list`,
        name: collection.h1,
        description: collection.intro,
        url,
        numberOfItems: posters.length,
        itemListElement: posters.map((poster, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: poster.title,
          url: absoluteUrl(collectionTileHref(poster, collection)),
          image: absoluteUrl(poster.imagePath),
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: breadcrumb,
      },
    ],
  };
}

export const GYM_OWNERS_PATH = "/gym-owners";

export function galleryJsonLd() {
  const url = absoluteUrl(GALLERY_PATH);
  return {
    "@context": SCHEMA,
    "@graph": [
      {
        "@type": "WebPage",
        "@id": url,
        name: "Ring Cards in the room",
        description:
          "Real photos of Ring Cards vintage-inspired Muay Thai prints on walls and in packaging.",
        url,
        isPartOf: { "@id": `${SITE_URL}/#website` },
      },
      ...GALLERY_ITEMS.map(item => ({
        "@type": "ImageObject",
        contentUrl: absoluteUrl(item.imagePath),
        description: item.alt,
        caption: item.caption,
      })),
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Gallery", item: url },
        ],
      },
    ],
  };
}

export function productsJsonLd() {
  const url = absoluteUrl(PRODUCTS_PATH);
  const cards = productOfferCards();
  return {
    "@context": SCHEMA,
    "@graph": [
      {
        "@type": "ItemList",
        "@id": `${url}#list`,
        name: "Offer prints",
        description:
          "Current Ring Cards offer landers: Classic unframed, wall mounted Classic, Premium framed, and the three-print Classic set.",
        url,
        numberOfItems: cards.length,
        itemListElement: cards.map((card, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: card.headline,
          url: absoluteUrl(card.href),
          image: absoluteUrl(card.imagePath),
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Products", item: url },
        ],
      },
    ],
  };
}

export function offerLanderJsonLd(slug: string) {
  const lander = LANDERS.find(entry => entry.slug === slug);
  if (!lander) return null;
  const url = absoluteUrl(landerPath(lander));
  return {
    "@context": SCHEMA,
    "@graph": [
      {
        "@type": "WebPage",
        "@id": url,
        name: lander.headline,
        description: lander.metaDescription,
        url,
        isPartOf: { "@id": `${SITE_URL}/#website` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Products", item: absoluteUrl(PRODUCTS_PATH) },
          { "@type": "ListItem", position: 3, name: lander.headline, item: url },
        ],
      },
    ],
  };
}

export function gymOwnersJsonLd() {
  const url = absoluteUrl(GYM_OWNERS_PATH);
  return {
    "@context": SCHEMA,
    "@graph": [
      {
        "@type": "WebPage",
        "@id": url,
        name: "Muay Thai gym wall art for owners",
        description:
          "Large-format vintage-inspired Muay Thai posters for gyms: A1 and 30 × 40″, framed or unframed, from Ring Cards.",
        url,
        isPartOf: { "@id": `${SITE_URL}/#website` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Gym owners", item: url },
        ],
      },
    ],
  };
}

/**
 * One poster and every variant it is sold in, plus its place in the site.
 * Holds only what the catalog, checkout and stated policies say: no ratings, reviews
 * or stock counts.
 */
export function journalIndexJsonLd() {
  const url = absoluteUrl(JOURNAL_PATH);
  return {
    "@context": SCHEMA,
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": url,
        name: "Journal",
        description:
          "Guides on poster sizes, framing, and vintage-inspired Thai fight-magazine cover art from Ring Cards.",
        url,
        isPartOf: { "@id": `${SITE_URL}/#website` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Journal", item: url },
        ],
      },
    ],
  };
}

export function journalArticleJsonLd(article: JournalArticle) {
  const url = absoluteUrl(journalArticlePath(article.slug));
  return {
    "@context": SCHEMA,
    "@graph": [
      {
        "@type": "Article",
        "@id": `${url}#article`,
        headline: article.h1,
        description: article.description,
        datePublished: article.datePublished,
        author: { "@type": "Organization", name: SITE_NAME },
        publisher: { "@id": ORGANIZATION_ID },
        mainEntityOfPage: url,
        url,
        isPartOf: { "@id": `${SITE_URL}/#website` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Journal", item: absoluteUrl(JOURNAL_PATH) },
          { "@type": "ListItem", position: 3, name: article.title, item: url },
        ],
      },
    ],
  };
}

export function posterJsonLd(poster: Poster) {
  const url = absoluteUrl(posterPath(poster));
  return {
    "@context": SCHEMA,
    "@graph": [
      {
        "@type": "ProductGroup",
        "@id": `${url}#product`,
        name: poster.title,
        description: poster.description,
        url,
        image: productImages(poster),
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

export function aboutJsonLd() {
  const url = absoluteUrl(ABOUT_PATH);
  return {
    "@context": SCHEMA,
    "@graph": [
      {
        "@type": "AboutPage",
        "@id": url,
        name: "About Ring Cards",
        description:
          "Ring Cards is a print shop in Ann Arbor, Michigan. New prints of original vintage-inspired Muay Thai artwork, printed to order.",
        url,
        isPartOf: { "@id": `${SITE_URL}/#website` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "About", item: url },
        ],
      },
    ],
  };
}

export function contactJsonLd() {
  const url = absoluteUrl(CONTACT_PATH);
  return {
    "@context": SCHEMA,
    "@graph": [
      {
        "@type": "ContactPage",
        "@id": url,
        name: "Contact Ring Cards",
        description:
          "Contact Ring Cards in Ann Arbor, Michigan. Send a message or write to the shop email. We reply within 1 business day.",
        url,
        isPartOf: { "@id": `${SITE_URL}/#website` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Contact", item: url },
        ],
      },
    ],
  };
}
