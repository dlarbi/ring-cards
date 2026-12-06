export type GalleryShot = "wall" | "wrap";

export type GalleryItem = {
  id: string;
  imagePath: string;
  /** Pixel size of the JPEG; keeps layout at the photo’s real proportions. */
  width: number;
  height: number;
  alt: string;
  caption: string;
  posterId: string;
  shot: GalleryShot;
};

export const GALLERY_PATH = "/gallery";

/** Live wall / mailer stills that belong on this product's image set (may be empty). */
export function galleryItemsForPoster(posterId: string): readonly GalleryItem[] {
  return GALLERY_ITEMS.filter(item => item.posterId === posterId);
}

/** Thumbnail label for a gallery still on the product page. */
export function galleryThumbLabel(shot: GalleryShot): string {
  return shot === "wall" ? "On the wall" : "In the mailer";
}

/** Real install and packaging photos — not catalog renders. */
export const GALLERY_ITEMS: readonly GalleryItem[] = [
  {
    id: "boxing-1974-wall",
    imagePath: "/gallery/boxing-1974-wall-v2.jpg",
    width: 1320,
    height: 1860,
    alt: "Framed Rungrit vs Thongnoi Ring Cards print in a black wood frame on a wood-paneled wall.",
    caption: "Rungrit vs Thongnoi, framed and hung on a wood-paneled wall.",
    posterId: "boxing-1974",
    shot: "wall",
  },
  {
    id: "boxing-1974-wrap",
    imagePath: "/gallery/boxing-1974-wrap-v2.jpg",
    width: 1320,
    height: 2072,
    alt: "Rungrit vs Thongnoi flat print in clear plastic wrap on a cardboard mailing mailer.",
    caption: "Rungrit vs Thongnoi, flat print in plastic wrap on the mailer.",
    posterId: "boxing-1974",
    shot: "wrap",
  },
  {
    id: "six-four-1993-wall",
    imagePath: "/gallery/six-four-1993-wall-v2.jpg",
    width: 1320,
    height: 2340,
    alt: "Framed Six Champions, Four Legends Ring Cards print on a wood-paneled wall.",
    caption: "Six Champions, Four Legends, framed and hung on a wood-paneled wall.",
    posterId: "six-four-1993",
    shot: "wall",
  },
  {
    id: "six-four-1993-wrap",
    imagePath: "/gallery/six-four-1993-wrap-v2.jpg",
    width: 1320,
    height: 2035,
    alt: "Six Champions, Four Legends flat print in clear plastic wrap on a cardboard mailing mailer.",
    caption: "Six Champions, Four Legends, flat print in plastic wrap on the mailer.",
    posterId: "six-four-1993",
    shot: "wrap",
  },
];