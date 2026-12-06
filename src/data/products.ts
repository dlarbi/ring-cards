import type { StaticImageData } from "next/image";
import { LANDERS, landerPath, type LanderConfig } from "./landers";
import { formatPrice, framedAlt, posterFor } from "./posters";
import { WALL_MOUNT_PHOTOS } from "./wall-mount-media";

/** Index of sellable Phase 2 offer landers. */
export const PRODUCTS_PATH = "/products";

export type ProductOfferCard = {
  slug: LanderConfig["slug"];
  offerId: string;
  href: string;
  headline: string;
  blurb: string;
  priceLabel: string;
  image: StaticImageData;
  imagePath: string;
  imageAlt: string;
};

const WALL_MOUNT_SLUG = "13x19-classic-wall-mount" as const;

/** Cards for `/products`: wall-mounted Classic first, then the other landers. */
export function productOfferCards(): readonly ProductOfferCard[] {
  const ordered = [
    ...LANDERS.filter(lander => lander.slug === WALL_MOUNT_SLUG),
    ...LANDERS.filter(lander => lander.slug !== WALL_MOUNT_SLUG),
  ];

  return ordered.map(lander => {
    const poster = posterFor(lander.defaultPosterId)!;
    const wall = lander.mediaShots?.[0] ? WALL_MOUNT_PHOTOS[0]! : undefined;
    const framed = lander.frameId === "framed";
    const image = wall ? wall.image : framed ? poster.framedImage : poster.image;
    const imagePath = wall
      ? wall.id === "wall-hang"
        ? "/media/wall-mount-promo/wall-hang.jpg"
        : lander.mediaShots![0]!.src
      : framed
        ? poster.framedImagePath
        : poster.imagePath;
    const imageAlt = wall ? wall.alt : framed ? framedAlt(poster) : poster.alt;

    return {
      slug: lander.slug,
      offerId: lander.offerId,
      href: landerPath(lander),
      headline: lander.headline,
      blurb: lander.subhead,
      priceLabel: formatPrice(lander.targetPrice),
      image,
      imagePath,
      imageAlt,
    };
  });
}
