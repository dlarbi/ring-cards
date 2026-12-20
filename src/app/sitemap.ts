import type { MetadataRoute } from "next";
import { GALLERY_ITEMS, GALLERY_PATH } from "@/data/gallery";
import { COLLECTIONS, collectionPath } from "@/data/collections";
import { JOURNAL_ARTICLES, JOURNAL_PATH, journalArticlePath } from "@/data/journal";
import { GIVEAWAY_PATH, GIVEAWAY_PRIZE_IMAGE } from "@/data/giveaway";
import { LANDERS, landerPath } from "@/data/landers";
import { ABOUT_PATH, CONTACT_PATH } from "@/data/contact";
import { RETURNS_PATH } from "@/data/policies";
import { PRODUCTS_PATH } from "@/data/products";
import { POSTERS, posterPath } from "@/data/posters";
import { absoluteUrl } from "@/data/site";
import { GYM_OWNERS_PATH } from "@/lib/structured-data";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: absoluteUrl("/") },
    ...POSTERS.map(poster => ({
      url: absoluteUrl(posterPath(poster)),
      images: [absoluteUrl(poster.imagePath)],
    })),
    { url: absoluteUrl(PRODUCTS_PATH) },
    ...LANDERS.map(lander => ({ url: absoluteUrl(landerPath(lander)) })),
    ...COLLECTIONS.map(collection => ({ url: absoluteUrl(collectionPath(collection)) })),
    { url: absoluteUrl(GYM_OWNERS_PATH) },
    {
      url: absoluteUrl(GIVEAWAY_PATH),
      images: [absoluteUrl(GIVEAWAY_PRIZE_IMAGE.url)],
    },
    {
      url: absoluteUrl(GALLERY_PATH),
      images: GALLERY_ITEMS.map(item => absoluteUrl(item.imagePath)),
    },
    { url: absoluteUrl(JOURNAL_PATH) },
    ...JOURNAL_ARTICLES.map(article => ({ url: absoluteUrl(journalArticlePath(article.slug)) })),
    { url: absoluteUrl(RETURNS_PATH) },
    { url: absoluteUrl(ABOUT_PATH) },
    { url: absoluteUrl(CONTACT_PATH) },
  ];
}