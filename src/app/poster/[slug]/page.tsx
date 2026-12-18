import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/seo/JsonLd";
import { ProductView } from "@/components/shop/ProductView";
import { FROM_PRICE, POSTERS, SIZES, formatPrice, posterFor, posterPath, type Poster } from "@/data/posters";
import { SITE_NAME, pageMetadata } from "@/data/site";
import { posterJsonLd } from "@/lib/structured-data";

// Every poster page is built ahead of time, so an unknown slug is answered with a real 404
// instead of a page that starts streaming with status 200.
export const ensureStatic = "navigation";

export function generateStaticParams() {
  return POSTERS.map(poster => ({ slug: poster.id }));
}

/** Leads with what is for sale (search results cut long descriptions), then describes the artwork. */
function metaDescription(poster: Poster): string {
  const sizeRange = `${SIZES[0].label} to ${SIZES[SIZES.length - 1].imperial}`;
  return `${poster.title}: vintage-inspired Muay Thai poster print, ${sizeRange}, framed or unframed, from ${formatPrice(FROM_PRICE)}. ${poster.description}`;
}

export async function generateMetadata({ params }: PageProps<"/poster/[slug]">): Promise<Metadata> {
  const poster = posterFor((await params).slug);
  if (!poster) return {};
  const title = `${poster.title} – Vintage-Inspired Muay Thai Poster`;
  const description = metaDescription(poster);
  return {
    title,
    description,
    ...pageMetadata({
      path: posterPath(poster),
      title: `${title} | ${SITE_NAME}`,
      description,
      image: { url: poster.imagePath, width: poster.image.width, height: poster.image.height, alt: poster.alt },
    }),
  };
}

export default async function PosterPage({ params }: PageProps<"/poster/[slug]">) {
  const poster = posterFor((await params).slug);
  if (!poster) notFound();
  return (
    <>
      <JsonLd data={posterJsonLd(poster)} />
      <ProductView posterId={poster.id} />
    </>
  );
}
