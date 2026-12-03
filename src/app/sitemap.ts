import type { MetadataRoute } from "next";
import { RETURNS_PATH } from "@/data/policies";
import { COLLECTIONS, collectionPath } from "@/data/collections";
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
    ...COLLECTIONS.map(collection => ({ url: absoluteUrl(collectionPath(collection)) })),
    { url: absoluteUrl(GYM_OWNERS_PATH) },
    { url: absoluteUrl(RETURNS_PATH) },
  ];
}
