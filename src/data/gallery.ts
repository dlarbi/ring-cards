export type GalleryShot = "wall" | "wrap";

export type GalleryItem = {
  id: string;
  imagePath: string;
  alt: string;
  caption: string;
  posterId: string;
  shot: GalleryShot;
};

export const GALLERY_PATH = "/gallery";

/** Real install and packaging photos — not catalog renders. */
export const GALLERY_ITEMS: readonly GalleryItem[] = [
  {
    id: "boxing-1974-wall",
    imagePath: "/gallery/boxing-1974-wall.jpg",
    alt: "Framed Rungrit vs Thongnoi Ring Cards print in a black wood frame on a wall above a bench in a room.",
    caption: "Rungrit vs Thongnoi, framed and hung in a home gym.",
    posterId: "boxing-1974",
    shot: "wall",
  },
  {
    id: "boxing-1974-wrap",
    imagePath: "/gallery/boxing-1974-wrap.jpg",
    alt: "Rungrit vs Thongnoi print in clear plastic wrap lying on a cardboard mailing mailer.",
    caption: "Rungrit vs Thongnoi, rolled print in wrap on the mailer.",
    posterId: "boxing-1974",
    shot: "wrap",
  },
  {
    id: "six-four-1993-wall",
    imagePath: "/gallery/six-four-1993-wall.jpg",
    alt: "Framed Six Champions, Four Legends Ring Cards print on a wall beside training gear in a room.",
    caption: "Six Champions, Four Legends, framed above a gym corner.",
    posterId: "six-four-1993",
    shot: "wall",
  },
  {
    id: "six-four-1993-wrap",
    imagePath: "/gallery/six-four-1993-wrap.jpg",
    alt: "Six Champions, Four Legends print in clear plastic wrap on a cardboard mailing mailer.",
    caption: "Six Champions, Four Legends, rolled print in wrap on the mailer.",
    posterId: "six-four-1993",
    shot: "wrap",
  },
];