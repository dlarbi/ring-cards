import { CURRENCY, unitShipping } from "@/data/checkout";
import { HANDLING_MAX_DAYS, TRANSIT_MAX_DAYS } from "@/data/policies";
import { galleryItemsForPoster } from "@/data/gallery";
import { POSTERS, finishFor, frameFor, posterPath, sizeFor, type Poster } from "@/data/posters";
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
 */
const shippingFields = (variant: Variant) =>
  [
    tag("g:country", FEED_COUNTRY),
    tag("g:price", money(unitShipping(variant.sizeId, variant.frameId, "US"))),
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
  return `${poster.description} Size ${size.label} (${size.metric}, ${size.imperial}). ${finish.label}: ${finish.description}. ${frame.label}: ${frame.description}.`;
}

function feedItem(poster: Poster, variant: Variant, channel: FeedChannel): string {
  const fields = [
    tag("g:id", variantSku(poster, variant)),
    tag("g:item_group_id", poster.id),
    tag("title", feedTitle(poster, variant)),
    tag("description", feedDescription(poster, variant)),
    tag("link", absoluteUrl(variantPath(poster, variant))),
    tag("g:canonical_link", absoluteUrl(posterPath(poster))),
    tag("g:image_link", absoluteUrl(poster.framedImagePath)),
    tag("g:additional_image_link", absoluteUrl(poster.imagePath)),
    ...galleryItemsForPoster(poster.id).map(item => tag("g:additional_image_link", absoluteUrl(item.imagePath))),
    tag("g:availability", AVAILABILITY[channel]),
    tag("g:price", money(variantPrice(variant))),
    tag("g:brand", SITE_NAME),
    tag("g:condition", "new"),
    tag("g:identifier_exists", "no"),
    tag("g:google_product_category", GOOGLE_CATEGORY),
    tag("g:size", variantSize(variant)),
    tag("g:material", variantMaterial(variant)),
    `<g:shipping>${shippingFields(variant)}</g:shipping>`,
  ];
  return `<item>${fields.join("")}</item>`;
}

/** Product feed (RSS 2.0 with Google's `g:` fields): one item per poster variant, straight from the catalog. */
export function productFeedXml(channel: FeedChannel): string {
  const items = POSTERS.flatMap(poster => VARIANTS.map(variant => feedItem(poster, variant, channel)));
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">',
    "<channel>",
    tag("title", SITE_NAME),
    tag("link", SITE_URL),
    tag("description", "Original vintage-inspired Muay Thai posters, framed or unframed."),
    ...items,
    "</channel>",
    "</rss>",
  ].join("\n");
}

export function feedResponse(channel: FeedChannel): Response {
  return new Response(productFeedXml(channel), { headers: { "content-type": "application/xml; charset=utf-8" } });
}
