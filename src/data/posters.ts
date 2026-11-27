import type { StaticImageData } from "next/image";

import pairNo6 from "../../public/posters/pair-no-6.jpg";
import siameseBoxing from "../../public/posters/siamese-boxing.jpg";
import siam1865 from "../../public/posters/siam-1865.jpg";
import banglaNights from "../../public/posters/bangla-nights.jpg";
import kalareNight from "../../public/posters/kalare-night.jpg";
import rajadamnern from "../../public/posters/rajadamnern.jpg";

export type SizeId = "a4" | "a3" | "a2" | "a1";

export type PrintSize = {
  id: SizeId;
  label: string;
  metric: string;
  imperial: string;
  price: number;
};

/** One A-series ratio (1:√2) for every size, so the art is never cropped. */
export const POSTER_RATIO = 1 / Math.SQRT2;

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
  series: "Fight card" | "Archive reprint";
  title: string;
  thai: string;
  place: string;
  year: string;
  blurb: string;
  image: StaticImageData;
  alt: string;
  credit: Credit;
};

export const POSTERS: readonly Poster[] = [
  {
    id: "pair-no-6",
    number: "No. 01",
    series: "Fight card",
    title: "Pair No. 6",
    thai: "คู่ที่ ๖",
    place: "Siam",
    year: "c. 1915",
    blurb:
      "Bang Malikham of Ubon, blue corner, against Tian Hemasidon of Phra Nakhon, red — set as a two-ink letterpress card around the original hand-lettered photograph.",
    image: pairNo6,
    alt: "Newsprint fight card headed มวยไทย and MUAY THAI in red, with a 1915 photograph of two boxers and blue and red corner names below.",
    credit: {
      author: "Unknown photographer",
      work: "Muay Thai Boran fighters Bang vs Tian, c. 1915",
      href: "https://commons.wikimedia.org/wiki/File:Muay_Thai_Boran_Fighters_Bang_vs_Tian_c1915.png",
      license: "Public domain",
    },
  },
  {
    id: "kalare-night",
    number: "Archive",
    series: "Archive reprint",
    title: "Kalare Night",
    thai: "เวทีมวยกาแล",
    place: "Chiang Mai",
    year: "2014",
    blurb:
      "A street card from the Kalare Night Bazaar stadium, Friday 24 January 2014 — super fights, seven top-class bouts, ringside 400 baht.",
    image: kalareNight,
    alt: "Orange Kalare Boxing Stadium fight poster for Friday 24 January 2014, matted on black with an archive caption.",
    credit: {
      author: "James Antrobus",
      work: "Chiang Mai, Thailand 71",
      href: "https://www.flickr.com/photos/96862558@N03/12363901595",
      license: "CC BY 2.0",
      licenseHref: "https://creativecommons.org/licenses/by/2.0/",
    },
  },
  {
    id: "bangla-nights",
    number: "No. 04",
    series: "Fight card",
    title: "Bangla Nights",
    thai: "ศึกมวยไทย",
    place: "Patong, Phuket",
    year: "2016",
    blurb:
      "Yellow stock, red band, blue corner — the modern stadium card, built around a head kick under the Bangla lights.",
    image: banglaNights,
    alt: "Yellow fight card with a red ศึกมวยไทย banner, a photograph of a head kick at Bangla Boxing Stadium and the word BANGLA in black.",
    credit: {
      author: "Mussi Katz",
      work: "Bangala Boxing Stadium - Phuket",
      href: "https://www.flickr.com/photos/52775988@N00/27400485634",
      license: "Public domain mark",
      licenseHref: "https://creativecommons.org/publicdomain/mark/1.0/",
    },
  },
  {
    id: "siamese-boxing",
    number: "No. 02",
    series: "Fight card",
    title: "Siamese Boxing",
    thai: "มวยไทย พระนคร",
    place: "Bangkok",
    year: "1920s",
    blurb:
      "A period postcard pulled into gold and black, framed like a royal programme — Phra Nakhon when the ring was still roped in the open air.",
    image: siameseBoxing,
    alt: "Black fight card with gold frame reading SIAMESE BOXING above a gold-toned 1920s photograph of two boxers in Bangkok.",
    credit: {
      author: "Unknown photographer",
      work: "Siamese Boxing in Bangkok (Muay Thai Boran), 1920s",
      href: "https://commons.wikimedia.org/wiki/File:Siamese_Boxing_in_Bangkok_(Muay_Thai_Boran)_1920s.png",
      license: "Public domain",
    },
  },
  {
    id: "rajadamnern",
    number: "Archive",
    series: "Archive reprint",
    title: "Rajadamnern",
    thai: "เวทีมวยราชดำเนิน",
    place: "Bangkok",
    year: "2014",
    blurb:
      "The grand old stadium front on Ratchadamnoen Avenue, hung with the week's billboard cards, photographed in October 2014.",
    image: rajadamnern,
    alt: "Photograph of the Rajadamnern Stadium facade hung with long fight-card billboards, matted on black with an archive caption.",
    credit: {
      author: "กสิณธร ราชโอรส",
      work: "เวทีมวยราชดำเนินในปี พ.ศ. (2)",
      href: "https://commons.wikimedia.org/wiki/File:%E0%B9%80%E0%B8%A7%E0%B8%97%E0%B8%B5%E0%B8%A1%E0%B8%A7%E0%B8%A2%E0%B8%A3%E0%B8%B2%E0%B8%8A%E0%B8%94%E0%B8%B3%E0%B9%80%E0%B8%99%E0%B8%B4%E0%B8%99%E0%B9%83%E0%B8%99%E0%B8%9B%E0%B8%B5_%E0%B8%9E.%E0%B8%A8_(2).jpg",
      license: "CC BY-SA 4.0",
      licenseHref: "https://creativecommons.org/licenses/by-sa/4.0/",
    },
  },
  {
    id: "siam-1865",
    number: "No. 03",
    series: "Fight card",
    title: "Siam 1865",
    thai: "มวยสยาม",
    place: "Siam",
    year: "1865",
    blurb:
      "A bout in Siam photographed by John Thomson in 1865 — พ.ศ. ๒๔๐๘ — pressed into fight-card red.",
    image: siam1865,
    alt: "Red fight card reading มวยสยาม over a black silhouette photograph of boxers in 1865, with 1865 in large black numerals.",
    credit: {
      author: "John Thomson",
      work: "Muay Thai match in Siam, 1865",
      href: "https://commons.wikimedia.org/wiki/File:Muay_Thai_match_in_Siam_1865_John_Thomson.jpg",
      license: "Public domain",
    },
  },
];

export const PAGE_CREDITS: readonly Credit[] = [
  {
    author: "Mussi Katz",
    work: "Thai boxing (Bangla Boxing Stadium), 2016 — hero",
    href: "https://commons.wikimedia.org/wiki/File:Thai_boxing_(26250363236).jpg",
    license: "Public domain",
  },
  {
    author: "Unknown photographer",
    work: "Muay Thai at Sanphet Maha Prasat Throne Hall, Ayutthaya, 1907",
    href: "https://commons.wikimedia.org/wiki/File:Muay_Thai_at_Sanphet_Maha_Prasat_Throne_Hall_in_Ayutthaya_1907.jpg",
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
