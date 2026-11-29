import type { StaticImageData } from "next/image";

import rajadamnern1986 from "../../public/posters/01-muay-siam-rajadamnern-1986.jpg";
import sixFourLegends from "../../public/posters/02-six-four-legends-1993.jpg";
import saengsakJaoruean from "../../public/posters/03-saengsak-jao-ruean-1993.jpg";
import lumpiniClassic from "../../public/posters/04-lumpini-classic-2026.jpg";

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

export const POSTERS: readonly Poster[] = [
  {
    id: "muay-siam-rajadamnern-1986",
    number: "No. 01",
    series: "Magazine cover",
    title: "Phetsak vs Jo Muangchon",
    thai: "มวยสยาม",
    place: "Rajadamnern, Bangkok",
    year: "1986",
    blurb:
      "Muay Siam cover for Phetsak against Jo Muangchon at Rajadamnern Stadium, 25 November 2529 (1986). Both fighters stand full length in blue and red trunks, with ring photos between them.",
    image: rajadamnern1986,
    alt: "Muay Siam magazine cover with Phetsak in blue trunks and Jo Muangchon in red trunks, billed for Rajadamnern Stadium on 25 November 1986.",
    credit: COVER_CREDIT("Phetsak vs Jo Muangchon cover"),
  },
  {
    id: "six-four-legends-1993",
    number: "No. 02",
    series: "Magazine cover",
    title: "Six Champions, Four Legends",
    thai: "มวยสยาม",
    place: "Thailand",
    year: "1993",
    blurb:
      "Muay Siam issue 712, 27 September 2536 (1993). Six Muay Thai world champions with their belts across the top, and four Thai medal winners below.",
    image: sixFourLegends,
    alt: "Muay Siam magazine cover issue 712 with six belted world champions above and four Thai fighters holding medals below, September 1993.",
    credit: COVER_CREDIT("Six Champions, Four Legends cover"),
  },
  {
    id: "saengsak-jao-ruean-1993",
    number: "No. 03",
    series: "Magazine cover",
    title: "Saengsak vs Jaoruean",
    thai: "มวยสยาม",
    place: "Rajadamnern, Bangkok",
    year: "1993",
    blurb:
      "Muay Siam issue 416 — the bantamweight title fight between Saengsak and Jaoruean at Rajadamnern Stadium, Sunday 15 August 2536 (1993), with five more fighters from the card along the bottom.",
    image: saengsakJaoruean,
    alt: "Pink Muay Siam magazine cover issue 416 with Saengsak and Jaoruean in garlands either side of a golden Buddha, for a Rajadamnern bantamweight title fight in August 1993.",
    credit: COVER_CREDIT("Saengsak vs Jaoruean cover"),
  },
  {
    id: "lumpini-classic-2026",
    number: "No. 04",
    series: "Magazine cover",
    title: "Lumpini Classic Night",
    thai: "มวยไทยสยาม",
    place: "Lumpini, Bangkok",
    year: "2026",
    blurb:
      "Muay Thai Siam special issue for Lumpini Classic Night, Monday 21 December 2026 at Lumpini Boxing Stadium. Phetsiri Jitmuangnon meets Ratchasak Sor. Kiatsiam in the main event, with two more pairs below.",
    image: lumpiniClassic,
    alt: "Muay Thai Siam magazine cover for Lumpini Classic Night on 21 December 2026, with Phetsiri and Ratchasak in garlands and belts and two undercard pairs below.",
    credit: COVER_CREDIT("Lumpini Classic Night cover"),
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
