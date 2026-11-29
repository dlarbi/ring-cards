import type { StaticImageData } from "next/image";

import muaySiamToday from "../../public/posters/01-muaysiam-today.jpg";
import fighter195 from "../../public/posters/02-fighter-195.jpg";
import orangeBelts from "../../public/posters/03-orange-belts.jpg";
import muaySiam1828 from "../../public/posters/04-muay-siam-1828.jpg";
import yodNakSu from "../../public/posters/05-yod-nak-su.jpg";
import tkFighter80 from "../../public/posters/06-tk-fighter-80.jpg";
import patongMonday from "../../public/posters/07-patong-monday.jpg";
import theFighter286 from "../../public/posters/08-the-fighter-286.jpg";

export type SizeId = "a4" | "a3" | "a2" | "a1";

export type PrintSize = {
  id: SizeId;
  label: string;
  metric: string;
  imperial: string;
  price: number;
};

/** Native ratio of the cover scans (1320 × 2868). */
export const POSTER_RATIO = 1320 / 2868;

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
    id: "muaysiam-today-339",
    number: "No. 01",
    series: "Magazine cover",
    title: "MuaySiam Today 339",
    thai: "มวยสยาม",
    place: "Thailand",
    year: "1992",
    blurb:
      "MuaySiam Today issue 339 — Wednesday 16 December 2535 (1992). Cover marks Olympic medallists and world champions.",
    image: muaySiamToday,
    alt: "MuaySiam Today magazine cover issue 339, December 1992, with fighters holding belts and Olympic medallists below.",
    credit: COVER_CREDIT("MuaySiam Today No. 339 cover"),
  },
  {
    id: "fighter-195",
    number: "No. 02",
    series: "Magazine cover",
    title: "Fighter 195",
    thai: "ไฟเตอร์",
    place: "Thailand",
    year: "c. 1990s",
    blurb:
      "Fighter magazine issue 195 — Songchai promotion card with Golden Era pairings, including Karuhat, Weerapol, Jaroenthong and Samransak.",
    image: fighter195,
    alt: "Fighter magazine cover issue 195 with Songchai logo and four garlanded Muay Thai fighters.",
    credit: COVER_CREDIT("Fighter No. 195 cover"),
  },
  {
    id: "muay-siam-1974",
    number: "No. 03",
    series: "Magazine cover",
    title: "Muay Siam 22 Aug",
    thai: "มวยสยาม",
    place: "Thailand",
    year: "1974",
    blurb:
      "Muay Siam cover dated Thursday 22 August 2517 (1974), year 7 of the magazine — two belted fighters on a red-orange field.",
    image: orangeBelts,
    alt: "1974 Muay Siam magazine cover with two championship fighters on a red-orange background, dated 22 August.",
    credit: COVER_CREDIT("Muay Siam, 22 Aug 2517 cover"),
  },
  {
    id: "muay-siam-1828",
    number: "No. 04",
    series: "Magazine cover",
    title: "Muay Siam 1828",
    thai: "มวยสยาม",
    place: "Thailand",
    year: "2008",
    blurb:
      "Muay Siam issue 1828 (BE 2551 / 2008). Two fighters raise arms over a stadium crowd; fight dates listed for Sept–Nov 2551.",
    image: muaySiam1828,
    alt: "Muay Siam magazine cover issue 1828 from 2008, two fighters celebrating with arms raised.",
    credit: COVER_CREDIT("Muay Siam No. 1828 cover"),
  },
  {
    id: "yod-nak-su-740",
    number: "No. 05",
    series: "Magazine cover",
    title: "Yod Nak Su 740",
    thai: "ยอดนักสู้",
    place: "Rajadamnern, Bangkok",
    year: "1994",
    blurb:
      "Yod Nak Su issue 740 — Suek Jao Muang Chon at Rajadamnern Stadium, Monday 19 December 2537 (1994). Kaensak Sor.Ploenjit vs Dejnern Sitphutphim.",
    image: yodNakSu,
    alt: "Yod Nak Su magazine cover issue 740 with Kaensak and Dejnern on a pink ground for a Rajadamnern card in December 1994.",
    credit: COVER_CREDIT("Yod Nak Su No. 740 cover"),
  },
  {
    id: "tk-fighter-80",
    number: "No. 06",
    series: "Magazine cover",
    title: "TK Fighter 80",
    thai: "ไฟเตอร์",
    place: "Thailand",
    year: "c. 1990s",
    blurb:
      "TK Fighter issue 80 — gym cover with two fighters beside a heavy bag; circular TK FIGHTER badge and ฉบับที่ 80.",
    image: tkFighter80,
    alt: "TK Fighter magazine cover issue 80 showing two Muay Thai fighters training outdoors next to a red heavy bag.",
    credit: COVER_CREDIT("TK Fighter No. 80 cover"),
  },
  {
    id: "patong-monday",
    number: "No. 07",
    series: "Stadium card",
    title: "Patong Monday Night",
    thai: "มวยไทยซูเปอร์ไฟต์",
    place: "Patong, Phuket",
    year: "2026",
    blurb:
      "Patong Boxing Stadium Monday Night Muaythai Super Fight card — 26 Oct 2026, Sainamyen Rd, with Topking Boxing branding.",
    image: patongMonday,
    alt: "Patong Boxing Stadium Monday Night Muaythai Super Fight poster for 26 October 2026 with fighter portraits on a flame background.",
    credit: COVER_CREDIT("Patong Boxing Stadium Monday Night card"),
  },
  {
    id: "the-fighter-286",
    number: "No. 08",
    series: "Magazine cover",
    title: "The Fighter 286",
    thai: "ไฟเตอร์",
    place: "Thailand",
    year: "c. 1990",
    blurb:
      "The Fighter issue 286 — Suek OneSongchai card billed as top Thai vs top Europe Muay, with Superlek vs Dekkers and Changpuek vs Peter Smit.",
    image: theFighter286,
    alt: "The Fighter magazine cover issue 286 for a Songchai Thailand vs Europe card featuring Dekkers, Changpuek and Superlek.",
    credit: COVER_CREDIT("The Fighter No. 286 cover"),
  },
];

export const PAGE_CREDITS: readonly Credit[] = [
  {
    author: "Mussi Katz",
    work: "Thai boxing (Bangla Boxing Stadium), 2016 — hero",
    href: "https://commons.wikimedia.org/wiki/File:Thai_boxing_(26250363236).jpg",
    license: "Public domain",
  },
];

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
