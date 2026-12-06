import type { StaticImageData } from "next/image";
import wallHang from "../../public/media/wall-mount-promo/wall-hang.jpg";
import dimsCallout from "../../public/media/wall-mount-promo/dims-callout.jpg";
import kitFlatlay from "../../public/media/wall-mount-promo/kit-flatlay.jpg";
import type { LanderMediaShotId } from "./landers";

export type WallMountPhoto = {
  id: LanderMediaShotId;
  image: StaticImageData;
  alt: string;
  label: string;
  caption: string;
};

/** Imported stills for the classic wall-mount promo lander (real proportions, never stretched). */
export const WALL_MOUNT_PHOTOS: readonly WallMountPhoto[] = [
  {
    id: "wall-hang",
    image: wallHang,
    alt: "Ring Cards print hung with wooden magnetic wall mount bars on a yellow wall",
    label: "On the wall",
    caption: "Wooden magnetic bars hold the print flush. Cord hangs from one nail.",
  },
  {
    id: "dims",
    image: dimsCallout,
    alt: "Wall mount bar width 13 inches with 0.7 by 0.55 inch bar cross-section callout",
    label: "Size callout",
    caption: "Bars span 13″. Each bar is about 0.7″ tall and 0.55″ deep.",
  },
  {
    id: "kit",
    image: kitFlatlay,
    alt: "Wall mount kit flatlay with magnetic wooden bars and hanging cord beside the print",
    label: "In the kit",
    caption: "Two magnetic bar pairs and a hanging cord. Clip the print, hang it up.",
  },
];

export function wallMountPhoto(id: LanderMediaShotId): WallMountPhoto {
  return WALL_MOUNT_PHOTOS.find(photo => photo.id === id) ?? WALL_MOUNT_PHOTOS[0]!;
}
