import type { StaticImageData } from "next/image";

import saensakWichannoi from "../../public/posters/01-boxing-1974.jpg";
import phetsakJo from "../../public/posters/02-phetsak-jo-1986.jpg";
import saengsakJaoruean from "../../public/posters/03-saengsak-jaoruean-1993.jpg";
import sixFour from "../../public/posters/04-six-four-1993.jpg";

export type SizeId = "a4" | "a3" | "a2" | "a1";

export type PrintSize = {
  id: SizeId;
  label: string;
  metric: string;
  imperial: string;
  price: number;
};

export const SIZES: readonly PrintSize[] = [
  { id: "a4", label: "A4", metric: "21 × 29.7 cm", imperial: "8.3 × 11.7 in", price: 28 },
  { id: "a3", label: "A3", metric: "29.7 × 42 cm", imperial: "11.7 × 16.5 in", price: 42 },
  { id: "a2", label: "A2", metric: "42 × 59.4 cm", imperial: "16.5 × 23.4 in", price: 64 },
  { id: "a1", label: "A1", metric: "59.4 × 84.1 cm", imperial: "23.4 × 33.1 in", price: 96 },
];

export const DEFAULT_SIZE: SizeId = "a3";

export type Credit = {
  author: string;
  work: string;
  href: string;
  license: string;
  licenseHref?: string;
};

export type Poster = {
  id: string;
  number: string;
  series: "Magazine cover" | "Stadium card";
  title: string;
  /** Thai line shown beside the number; the cover's Buddhist Era year. */
  thai: string;
  place: string;
  year: string;
  blurb: string;
  image: StaticImageData;
  alt: string;
  credit: Credit;
};

const COVER_CREDIT = (work: string): Credit => ({
  author: "Ring Cards collection",
  work,
  href: "#credits",
  license: "All rights reserved",
});

// Copy names fighters, cities and dates only: no stadium, promotion or magazine brands.
export const POSTERS: readonly Poster[] = [
  {
    id: "boxing-1974",
    number: "No. 01",
    series: "Magazine cover",
    title: "Saensak vs Wichannoi",
    thai: "พ.ศ. 2517",
    place: "Thailand",
    year: "1974",
    blurb:
      "Weekly fight-magazine cover, issue 91, Thursday 19 September 2517 (1974). Saensak in red trunks and Wichannoi in yellow square up in front of the ropes, with four more fighters from the card around them.",
    image: saensakWichannoi,
    alt: "Fight-magazine cover from September 1974 with Saensak in red trunks and Wichannoi in yellow trunks in front of the ring ropes, four more fighters' portraits around them.",
    credit: COVER_CREDIT("Saensak vs Wichannoi cover"),
  },
  {
    id: "phetsak-jo-1986",
    number: "No. 02",
    series: "Magazine cover",
    title: "Phetsak vs Jo Muangchon",
    thai: "พ.ศ. 2529",
    place: "Bangkok, Thailand",
    year: "1986",
    blurb:
      "Fight-magazine cover for Phetsak against Jo Muangchon, 25 November 2529 (1986). Both fighters stand full length in blue and red trunks, with ring photos between them.",
    image: phetsakJo,
    alt: "Fight-magazine cover with Phetsak in blue trunks and Jo Muangchon in red trunks, billed for 25 November 1986.",
    credit: COVER_CREDIT("Phetsak vs Jo Muangchon cover"),
  },
  {
    id: "saengsak-jaoruean-1993",
    number: "No. 03",
    series: "Magazine cover",
    title: "Saengsak vs Jaoruean",
    thai: "พ.ศ. 2536",
    place: "Bangkok, Thailand",
    year: "1993",
    blurb:
      "Issue 416 — the bantamweight title fight between Saengsak and Jaoruean, Sunday 15 August 2536 (1993), with five more fighters from the card along the bottom.",
    image: saengsakJaoruean,
    alt: "Pink fight-magazine cover, issue 416, with Saengsak and Jaoruean in garlands either side of a golden Buddha, for a bantamweight title fight in August 1993.",
    credit: COVER_CREDIT("Saengsak vs Jaoruean cover"),
  },
  {
    id: "six-four-1993",
    number: "No. 04",
    series: "Magazine cover",
    title: "Six Champions, Four Legends",
    thai: "พ.ศ. 2536",
    place: "Thailand",
    year: "1993",
    blurb:
      "Issue 712, 27 September 2536 (1993). Six Muay Thai world champions with their belts across the top, and four Thai medal winners below.",
    image: sixFour,
    alt: "Fight-magazine cover, issue 712, with six belted world champions above and four Thai fighters holding medals below, September 1993.",
    credit: COVER_CREDIT("Six Champions, Four Legends cover"),
  },
];

/** Width over height of a cover; the covers don't all share one shape. */
export const posterRatio = (poster: Poster) => poster.image.width / poster.image.height;

export function priceFor(sizeId: SizeId): number {
  return SIZES.find(size => size.id === sizeId)?.price ?? 0;
}

export function sizeFor(sizeId: SizeId): PrintSize {
  return SIZES.find(size => size.id === sizeId) ?? SIZES[0];
}

export function posterFor(posterId: string): Poster | undefined {
  return POSTERS.find(poster => poster.id === posterId);
}

export const formatPrice = (amount: number) => `$${amount.toFixed(0)}`;
