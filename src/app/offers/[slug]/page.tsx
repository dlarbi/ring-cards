import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/seo/JsonLd";
import { OfferLander } from "@/components/shop/OfferLander";
import { LANDER_SLUGS, landerFor, landerPath } from "@/data/landers";
import { framedAlt, posterFor } from "@/data/posters";
import { SITE_NAME, pageMetadata, type ShareImage } from "@/data/site";
import { offerLanderJsonLd } from "@/lib/structured-data";

type OfferPageProps = PageProps<"/offers/[slug]">;

export const ensureStatic = "navigation";

export function generateStaticParams() {
  return LANDER_SLUGS.map(slug => ({ slug }));
}

export async function generateMetadata({ params }: OfferPageProps): Promise<Metadata> {
  const { slug } = await params;
  const lander = landerFor(slug);
  if (!lander) return {};

  const poster = posterFor(lander.defaultPosterId);
  const wallShot = lander.mediaShots?.[0];
  const image: ShareImage | undefined = wallShot
    ? {
        url: wallShot.src,
        width: 1122,
        height: 1402,
        alt: wallShot.alt,
      }
    : poster
      ? {
          url: lander.frameId === "framed" ? poster.framedImagePath : poster.imagePath,
          width: lander.frameId === "framed" ? poster.framedImage.width : poster.image.width,
          height: lander.frameId === "framed" ? poster.framedImage.height : poster.image.height,
          alt: lander.frameId === "framed" ? framedAlt(poster) : poster.alt,
        }
      : undefined;

  return {
    title: lander.metaTitle,
    description: lander.metaDescription,
    ...pageMetadata({
      path: landerPath(lander),
      title: `${lander.metaTitle} | ${SITE_NAME}`,
      description: lander.metaDescription,
      image,
    }),
  };
}

export default async function OfferPage({ params }: OfferPageProps) {
  const { slug } = await params;
  const lander = landerFor(slug);
  if (!lander) notFound();
  const jsonLd = offerLanderJsonLd(lander.slug);
  return (
    <>
      {jsonLd ? <JsonLd data={jsonLd} /> : null}
      <OfferLander lander={lander} />
    </>
  );
}
