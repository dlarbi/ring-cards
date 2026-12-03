import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/seo/JsonLd";
import { ProductView } from "@/components/shop/ProductView";
import { POSTERS, formatPrice, posterFor, posterPath } from "@/data/posters";
import { SITE_NAME, pageMetadata } from "@/data/site";
import { VARIANTS, variantFor, variantLabel, variantPrice } from "@/data/variants";
import { posterJsonLd } from "@/lib/structured-data";

// Landing pages for product feeds and ads: the poster page with one variant already selected.
// All are built ahead of time, so an unknown poster or variant is answered with a real 404.
export const ensureStatic = "navigation";

export function generateStaticParams() {
  return POSTERS.flatMap(poster => VARIANTS.map(variant => ({ slug: poster.id, variant: variant.key })));
}

async function resolve(params: PageProps<"/poster/[slug]/[variant]">["params"]) {
  const { slug, variant: key } = await params;
  const poster = posterFor(slug);
  const variant = variantFor(key);
  return poster && variant ? { poster, variant } : undefined;
}

export async function generateMetadata({ params }: PageProps<"/poster/[slug]/[variant]">): Promise<Metadata> {
  const found = await resolve(params);
  if (!found) return {};
  const { poster, variant } = found;
  const title = `${poster.title} – ${variantLabel(variant)}`;
  const description = `${poster.title}: vintage-inspired Muay Thai poster print, ${variantLabel(variant)}, ${formatPrice(variantPrice(variant))}. ${poster.description}`;
  return {
    title,
    description,
    // Canonical is the poster page: search engines index one page per poster, not one per variant.
    ...pageMetadata({
      path: posterPath(poster),
      title: `${title} | ${SITE_NAME}`,
      description,
      image: { url: poster.imagePath, width: poster.image.width, height: poster.image.height, alt: poster.alt },
    }),
  };
}

export default async function VariantPage({ params }: PageProps<"/poster/[slug]/[variant]">) {
  const found = await resolve(params);
  if (!found) notFound();
  const { poster, variant } = found;
  return (
    <>
      <JsonLd data={posterJsonLd(poster)} />
      <ProductView
        key={variant.key}
        posterId={poster.id}
        initialSizeId={variant.sizeId}
        initialFinishId={variant.finishId}
        initialFrameId={variant.frameId}
      />
    </>
  );
}
