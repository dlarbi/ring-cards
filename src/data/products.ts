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

/** Cards for `/products`: one per lander, in rotation order. */
export function productOfferCards(): readonly ProductOfferCard[] {
  return LANDERS.map(lander => {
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
