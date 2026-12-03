import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/data/site";

// Checkout pages are left crawlable on purpose: they carry `noindex`, which a crawler can only obey if it may fetch them.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
