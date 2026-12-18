import { CURRENCY, unitShipping } from "@/data/checkout";
import { HANDLING_MAX_DAYS, TRANSIT_MAX_DAYS } from "@/data/policies";
import { galleryItemsForPoster } from "@/data/gallery";
import { LANDERS, landerPath, type LanderConfig } from "@/data/landers";
import { PRODUCTS_PATH } from "@/data/products";
import {
  POSTERS,
  finishFor,
  frameFor,
  posterFor,
  posterPath,
  sizeFor,
  type Poster,
} from "@/data/posters";
import { SITE_NAME, SITE_URL, absoluteUrl } from "@/data/site";
import {
  VARIANTS,
  variantMaterial,
  variantPath,
  variantPrice,
  variantSize,
  variantSku,
  type Variant,
} from "@/data/variants";

/** Which shopping channel the feed is for; they share every field except how availability is spelled. */
export type FeedChannel = "google" | "pinterest";

const PRICE_CURRENCY = CURRENCY.toUpperCase();

/** Feeds are submitted for the United States: prices and shipping are in USD only. */
const FEED_COUNTRY = "US";

/** Every variant is printed to order, so none is ever out of stock. */
const AVAILABILITY: Record<FeedChannel, string> = { google: "in_stock", pinterest: "in stock" };

const GOOGLE_CATEGORY = "Home & Garden > Decor > Artwork > Posters, Prints, & Visual Artwork";

/** Stable feed id for a Phase 2 offer lander (not a catalog PDP SKU). */
export const offerFeedId = (lander: LanderConfig) => `offer-${lander.slug}`;

const money = (amount: number) => `${amount.toFixed(2)} ${PRICE_CURRENCY}`;

const escapeXml = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

const tag = (name: string, value: string) => `<${name}>${escapeXml(value)}</${name}>`;

/**
 * Shipping to the feed country: the rate checkout charges, and the longest a piece takes
 * to make and to travel. Only the maximums are stated; the minimums are optional and unknown.
 * `units` is for multi-print offers (checkout sums shipping per print).
 */
const shippingFields = (sizeId: Variant["sizeId"], frameId: Variant["frameId"], units = 1) =>
  [
    tag("g:country", FEED_COUNTRY),
    tag("g:price", money(unitShipping(sizeId, frameId, "US") * Math.max(1, units))),
    tag("g:max_handling_time", String(HANDLING_MAX_DAYS)),
    tag("g:max_transit_time", String(TRANSIT_MAX_DAYS)),
  ].join("");

/** Listed as new prints, so the title says vintage-inspired rather than vintage. */
function feedTitle(poster: Poster, variant: Variant): string {
  const frame = frameFor(variant.frameId);
  const finish = finishFor(variant.finishId);
  return `${poster.title} – Vintage-Inspired Muay Thai Poster, ${sizeFor(variant.sizeId).label}, ${finish.label}, ${frame.label}`;
}

function feedDescription(poster: Poster, variant: Variant): string {
  const size = sizeFor(variant.sizeId);
  const finish = finishFor(variant.finishId);
  const frame = frameFor(variant.frameId);
  return `New print of original vintage-inspired artwork, not an authentic vintage event poster. ${poster.description} Size ${size.label} (${size.metric}, ${size.imperial}). ${finish.label}: ${finish.description}. ${frame.label}: ${frame.description}.`;
}

/**
 * Primary image must match the advertised frame: framed photo for framed SKUs,
 * flat cover for unframed. Mismatch (framed photo on unframed offers) is a
 * Merchant Center misrepresentation / inaccurate product risk.
 */
function catalogFeedImages(poster: Poster, variant: Variant): { primary: string; extra: string[] } {
  const framed = absoluteUrl(poster.framedImagePath);
  const flat = absoluteUrl(poster.imagePath);
  const gallery = galleryItemsForPoster(poster.id).map(item => absoluteUrl(item.imagePath));
  if (variant.frameId === "framed") {
    return { primary: framed, extra: [flat, ...gallery] };
  }
  return { primary: flat, extra: [framed, ...gallery] };
}

function feedItem(poster: Poster, variant: Variant, channel: FeedChannel): string {
  const images = catalogFeedImages(poster, variant);
  const fields = [
    tag("g:id", variantSku(poster, variant)),
    tag("g:item_group_id", poster.id),
    tag("title", feedTitle(poster, variant)),
    tag("description", feedDescription(poster, variant)),
    tag("link", absoluteUrl(variantPath(poster, variant))),
    tag("g:canonical_link", absoluteUrl(posterPath(poster))),
    tag("g:image_link", images.primary),
    ...images.extra.map(src => tag("g:additional_image_link", src)),
    tag("g:availability", AVAILABILITY[channel]),
    tag("g:price", money(variantPrice(variant))),
    tag("g:brand", SITE_NAME),
    tag("g:condition", "new"),
    tag("g:identifier_exists", "no"),
    tag("g:google_product_category", GOOGLE_CATEGORY),
    tag("g:size", variantSize(variant)),
    tag("g:material", variantMaterial(variant)),
    `<g:shipping>${shippingFields(variant.sizeId, variant.frameId)}</g:shipping>`,
  ];
  return `<item>${fields.join("")}</item>`;
}

function offerFeedTitle(lander: LanderConfig): string {
  return `${lander.headline} – Vintage-Inspired Muay Thai Poster Offer`;
}

function offerFeedDescription(lander: LanderConfig): string {
  return `${lander.metaDescription} ${lander.includes.join(" ")}`;
}

function offerFeedImage(lander: LanderConfig): { primary: string; extra: string[] } {
  const wall = lander.mediaShots?.[0];
  if (wall) {
    return {
      primary: absoluteUrl(wall.src),
      extra: lander.mediaShots!.slice(1).map(shot => absoluteUrl(shot.src)),
    };
  }
  const poster = posterFor(lander.defaultPosterId)!;
  if (lander.frameId === "framed") {
    return {
      primary: absoluteUrl(poster.framedImagePath),
      extra: [absoluteUrl(poster.imagePath)],
    };
  }
  return {
    primary: absoluteUrl(poster.imagePath),
    extra: [absoluteUrl(poster.framedImagePath)],
  };
}

function offerFeedItem(lander: LanderConfig, channel: FeedChannel): string {
  const images = offerFeedImage(lander);
  const size = sizeFor(lander.sizeId);
  const finish = finishFor(lander.finishId);
  const frame = frameFor(lander.frameId);
  /** Collection landers charge shipping per print; match checkout unit sum. */
  const shipUnits = lander.kind === "collection" ? (lander.pickCount ?? lander.defaultPosterIds?.length ?? 1) : 1;
  const fields = [
    tag("g:id", offerFeedId(lander)),
    tag("g:item_group_id", "offer-landers"),
    tag("title", offerFeedTitle(lander)),
    tag("description", offerFeedDescription(lander)),
    tag("link", absoluteUrl(landerPath(lander))),
    tag("g:canonical_link", absoluteUrl(PRODUCTS_PATH)),
    tag("g:image_link", images.primary),
    ...images.extra.map(src => tag("g:additional_image_link", src)),
    tag("g:availability", AVAILABILITY[channel]),
    tag("g:price", money(lander.targetPrice)),
    tag("g:brand", SITE_NAME),
    tag("g:condition", "new"),
    tag("g:identifier_exists", "no"),
    tag("g:google_product_category", GOOGLE_CATEGORY),
    tag("g:size", `${size.label} (${size.metric})`),
    tag("g:material", `${finish.label}, ${frame.label}`),
    `<g:shipping>${shippingFields(lander.sizeId, lander.frameId, shipUnits)}</g:shipping>`,
  ];
  return `<item>${fields.join("")}</item>`;
}

/** Product feed (RSS 2.0 with Google's `g:` fields): catalog variants plus Phase 2 offer landers. */
export function productFeedXml(channel: FeedChannel): string {
  const catalogItems = POSTERS.flatMap(poster =>
    VARIANTS.map(variant => feedItem(poster, variant, channel)),
  );
  const offerItems = LANDERS.map(lander => offerFeedItem(lander, channel));
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">',
    "<channel>",
    tag("title", SITE_NAME),
    tag("link", SITE_URL),
    tag("description", "Original vintage-inspired Muay Thai posters, framed or unframed."),
    ...catalogItems,
    ...offerItems,
    "</channel>",
    "</rss>",
  ].join("\n");
}

export function feedResponse(channel: FeedChannel): Response {
  return new Response(productFeedXml(channel), { headers: { "content-type": "application/xml; charset=utf-8" } });
}
