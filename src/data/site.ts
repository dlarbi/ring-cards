import type { Metadata } from "next";

/** Production origin. Canonicals, the sitemap and share tags always point here, whatever host serves the build. */
export const SITE_URL = "https://muaythairingcards.com";

export const SITE_NAME = "Ring Cards";

/** The longer name the shop also goes by; tells search engines both names mean this site. */
export const SITE_ALTERNATE_NAME = "Muay Thai Ring Cards";

/** Square brand mark under `public/`, for the Organization entry in structured data. */
export const SITE_LOGO = "/marketing/ring-cards-logo.jpg";

/** Pinterest's website-claim code for this domain, issued in Pinterest's claim settings. Public, not a secret. */
export const PINTEREST_DOMAIN_VERIFY = "9974fd4ef0a0ed6f44087412990e898c";

export const HOME_TITLE = `Vintage Muay Thai Posters & Wall Art | ${SITE_NAME}`;

export const HOME_DESCRIPTION =
  "Shop Golden Era-inspired Muay Thai fight posters and Thai boxing magazine art. Available framed or unframed, from A4 to 30 × 40 inches.";

export type ShareImage = {
  /** Path under `public/`, so the URL never changes between builds. */
  url: string;
  width: number;
  height: number;
  alt: string;
};

/** Link-preview image for pages that have no artwork of their own. */
export const SHARE_IMAGE: ShareImage = {
  url: "/marketing/ring-cards-in-the-box.jpg",
  width: 1672,
  height: 941,
  alt: "Framed Ring Cards print in a black wood frame beside a rolled print in a mailing tube",
};

export const absoluteUrl = (path: string) => new URL(path, SITE_URL).toString();

type PageMetadataInput = {
  path: string;
  /** Full title as shown in a link preview, brand included. */
  title: string;
  description: string;
  image?: ShareImage;
};

/**
 * Canonical and share tags for one page. Set per page, never in the layout:
 * nested routes inherit a layout's canonical and would all point at one URL.
 */
export function pageMetadata({
  path,
  title,
  description,
  image = SHARE_IMAGE,
}: PageMetadataInput): Pick<Metadata, "alternates" | "openGraph" | "twitter"> {
  return {
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: "en_US",
      url: path,
      title,
      description,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [{ url: image.url, alt: image.alt }],
    },
  };
}
