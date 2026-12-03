import type { MetadataRoute } from "next";
import { RETURNS_PATH } from "@/data/policies";
import { POSTERS, posterPath } from "@/data/posters";
import { absoluteUrl } from "@/data/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: absoluteUrl("/") },
    ...POSTERS.map(poster => ({
      url: absoluteUrl(posterPath(poster)),
      images: [absoluteUrl(poster.imagePath)],
    })),
    { url: absoluteUrl(RETURNS_PATH) },
  ];
}
