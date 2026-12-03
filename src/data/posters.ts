import type { StaticImageData } from "next/image";

import rungritThongnoi from "../../public/posters/01-boxing-1974.jpg";
import phetsakJo from "../../public/posters/02-phetsak-jo-1986.jpg";
import saengsakJaoruean from "../../public/posters/03-saengsak-jaoruean-1993.jpg";
import sixFour from "../../public/posters/04-six-four-1993.jpg";
import saranyodSaransak from "../../public/posters/05-fighter-195.jpg";
import dualFighters from "../../public/posters/06-dual-fighters-orange-green.jpg";
import championGreen from "../../public/posters/07-champion-green.jpg";
import boxing1974Framed from "../../public/posters/framed/boxing-1974.jpg";
import phetsakJoFramed from "../../public/posters/framed/phetsak-jo-1986.jpg";
import saengsakJaorueanFramed from "../../public/posters/framed/saengsak-jaoruean-1993.jpg";
import sixFourFramed from "../../public/posters/framed/six-four-1993.jpg";
import fighter195Framed from "../../public/posters/framed/fighter-195.jpg";
import dualFightersFramed from "../../public/posters/framed/dual-fighters.jpg";
import championGreenFramed from "../../public/posters/framed/champion-green.jpg";

export type SizeId = "a4" | "a3" | "a2" | "a1" | "s30x40";

export type PrintSize = {
  id: SizeId;
  label: string;
  metric: string;
  imperial: string;
};

export const SIZES: readonly PrintSize[] = [
  { id: "a4", label: "A4", metric: "21 × 29.7 cm", imperial: "8.3 × 11.7 in" },
  { id: "a3", label: "A3", metric: "29.7 × 42 cm", imperial: "11.7 × 16.5 in" },
  { id: "a2", label: "A2", metric: "42 × 59.4 cm", imperial: "16.5 × 23.4 in" },
  { id: "a1", label: "A1", metric: "59.4 × 84.1 cm", imperial: "23.4 × 33.1 in" },
  { id: "s30x40", label: '30 × 40″', metric: "76.2 × 101.6 cm", imperial: "30 × 40 in" },
];

export const DEFAULT_SIZE: SizeId = "a3";

export type FinishId = "classic" | "premium";

export type Finish = {
  id: FinishId;
  label: string;
  description: string;
};

export const FINISHES: readonly Finish[] = [
  { id: "classic", label: "Classic", description: "Heavyweight matte poster stock" },
  { id: "premium", label: "Premium Matte", description: "Museum-weight matte, heavier and smoother" },
];

export const DEFAULT_FINISH: FinishId = "classic";

export type FrameId = "unframed" | "framed";

export type FrameOption = {
  id: FrameId;
  label: string;
  description: string;
};

export const FRAMES: readonly FrameOption[] = [
  { id: "unframed", label: "Unframed", description: "Rolled in a tube" },
  { id: "framed", label: "Framed", description: "Black wood frame, ready to hang" },
];

export const DEFAULT_FRAME: FrameId = "unframed";

// Prices in USD by frame → size → finish, matching the published price list.
const PRICES: Record<FrameId, Record<SizeId, Record<FinishId, number>>> = {
  unframed: {
    a4: { classic: 19.99, premium: 24.99 },
    a3: { classic: 29.99, premium: 39.99 },
    a2: { classic: 39.99, premium: 64.99 },
    a1: { classic: 54.99, premium: 84.99 },
    s30x40: { classic: 69.99, premium: 109.99 },
  },
  framed: {
    a4: { classic: 39.99, premium: 44.99 },
    a3: { classic: 54.99, premium: 64.99 },
    a2: { classic: 89.99, premium: 114.99 },
    a1: { classic: 129.99, premium: 159.99 },
    s30x40: { classic: 159.99, premium: 199.99 },
  },
};

export type Poster = {
  id: string;
  number: string;
  series: "Magazine cover" | "Stadium card";
  title: string;
  /** Thai line shown beside the number: the cover's date in the Thai calendar. */
  thai: string;
  place: string;
  /** Short date as printed on the cover; a year where the cover gives one. */
  date: string;
  blurb: string;
  /** Longer copy for PDP, meta description, JSON-LD and feeds — what is on the cover, the era, sizes and where it suits. */
  description: string;
  image: StaticImageData;
  /** The cover's file under `public/`: a URL that stays the same across builds. Share tags and the sitemap use it; feeds and structured data list it second. */
  imagePath: string;
  alt: string;
  /** The same artwork photographed in a black wood frame. One frame and one size; not every option. The lead image on product pages, in feeds and in structured data. */
  framedImage: StaticImageData;
  framedImagePath: string;
  /** When false, catalog/PDP only — omitted from the home splash wall. Default true. */
  onHero?: boolean;
};

// Copy frames each piece as original vintage-inspired artwork (not a real bout or
// issue). Names fighters, cities and dates only — no stadium, promotion or magazine brands.
export const POSTERS: readonly Poster[] = [
  {
    id: "boxing-1974",
    number: "No. 01",
    series: "Magazine cover",
    title: "Rungrit vs Thongnoi",
    thai: "พ.ศ. 2517",
    place: "Thailand",
    date: "1974",
    blurb:
      "Original vintage-inspired artwork styled as a weekly fight-magazine cover — issue 91, Thursday 19 September 2517 (1974). Rungrit in red trunks and Thongnoi in yellow square up in front of the ropes, with four more fighters around them.",
    description:
      "Vintage-inspired artwork styled after a 1970s Thai weekly fight magazine: Rungrit and Thongnoi square up between the ropes while four more fighters ring the cover. Order from A4 to 30 × 40″, framed in black wood or unframed; it suits a home office, training corner, or hallway wall.",
    image: rungritThongnoi,
    imagePath: "/posters/01-boxing-1974.jpg",
    framedImage: boxing1974Framed,
    framedImagePath: "/posters/framed/boxing-1974.jpg",
    alt: "Original vintage-inspired fight-magazine artwork: two fighters in red and yellow trunks in front of the ring ropes, with four more fighters' portraits around them.",
  },
  {
    id: "phetsak-jo-1986",
    number: "No. 02",
    series: "Magazine cover",
    title: "Phetsak vs Jo Muangchon",
    thai: "พ.ศ. 2529",
    place: "Bangkok, Thailand",
    date: "1986",
    blurb:
      "Original vintage-inspired artwork styled as a fight-magazine cover for Phetsak and Jo Muangchon, dated 25 November 2529 (1986). Both fighters stand full length in blue and red trunks, with ring photos between them.",
    description:
      "Vintage-inspired artwork in the look of a mid-1980s Bangkok fight magazine, with Phetsak and Jo Muangchon shown full length in blue and red trunks and smaller ring photos between them. Available framed or unframed from A4 through 30 × 40″; a strong single print for a bedroom or gym entryway.",
    image: phetsakJo,
    imagePath: "/posters/02-phetsak-jo-1986.jpg",
    framedImage: phetsakJoFramed,
    framedImagePath: "/posters/framed/phetsak-jo-1986.jpg",
    alt: "Original vintage-inspired fight-magazine artwork with Phetsak in blue trunks and Jo Muangchon in red trunks.",
  },
  {
    id: "saengsak-jaoruean-1993",
    number: "No. 03",
    series: "Magazine cover",
    title: "Saengsak vs Jaoruean",
    thai: "พ.ศ. 2536",
    place: "Bangkok, Thailand",
    date: "1993",
    blurb:
      "Original vintage-inspired artwork styled as issue 416 — Saengsak and Jaoruean as a bantamweight title bout, Sunday 15 August 2536 (1993), with five more fighters along the bottom.",
    description:
      "Vintage-inspired artwork styled after early-1990s Thai fight weeklies: Saengsak and Jaoruean face off on a pink ground with a golden Buddha between them and five more fighters along the bottom. Choose A4 to 30 × 40″, framed or rolled; the bold colour reads well on a living-room or studio wall.",
    image: saengsakJaoruean,
    imagePath: "/posters/03-saengsak-jaoruean-1993.jpg",
    framedImage: saengsakJaorueanFramed,
    framedImagePath: "/posters/framed/saengsak-jaoruean-1993.jpg",
    alt: "Original vintage-inspired pink fight-magazine artwork with Saengsak and Jaoruean in garlands either side of a golden Buddha.",
  },
  {
    id: "six-four-1993",
    number: "No. 04",
    series: "Magazine cover",
    title: "Six Champions, Four Legends",
    thai: "พ.ศ. 2536",
    place: "Thailand",
    date: "1993",
    blurb:
      "Original vintage-inspired artwork styled as issue 712, 27 September 2536 (1993): six belted champions across the top and four Thai medalists below.",
    description:
      "Vintage-inspired artwork laid out like a 1990s magazine special issue — six belted champions across the top and four Thai fighters with medals below. Prints run from A4 to 30 × 40″ with optional black wood framing; the stacked portraits work above a bag-work area or a wide gym wall.",
    image: sixFour,
    imagePath: "/posters/04-six-four-1993.jpg",
    framedImage: sixFourFramed,
    framedImagePath: "/posters/framed/six-four-1993.jpg",
    alt: "Original vintage-inspired fight-magazine artwork with six belted champions above and four Thai fighters holding medals below.",
  },
  {
    id: "fighter-195",
    number: "No. 05",
    series: "Magazine cover",
    title: "Saranyod vs Saransak",
    thai: "ศุกร์ 25 พ.ย.",
    place: "Bangkok, Thailand",
    date: "25 November",
    blurb:
      "Original vintage-inspired artwork styled as issue 195, with Saranyod and Saransak for Friday 25 November in Bangkok. Two fighters in garlands up top, and four more lined up across the main photo.",
    description:
      "Vintage-inspired artwork in the tone of a classic Friday-night fight-magazine cover: Saranyod and Saransak in garlands above four more fighters across the main photo, dated 25 November in Bangkok. Order framed or unframed from A4 through 30 × 40″; pairs cleanly with a sofa wall or a reception desk.",
    image: saranyodSaransak,
    imagePath: "/posters/05-fighter-195.jpg",
    framedImage: fighter195Framed,
    framedImagePath: "/posters/framed/fighter-195.jpg",
    alt: "Original vintage-inspired fight-magazine artwork with two garlanded fighters in blue and pink trunks above four more fighters in garlands.",
  },
  {
    id: "dual-fighters",
    number: "No. 06",
    series: "Magazine cover",
    title: "Main Event",
    thai: "คู่เอก",
    place: "Thailand",
    date: "Main event",
    blurb:
      "Original vintage-inspired artwork framed as a fight-magazine main-event cover — two fighters in yellow and purple trunks against orange, green and Thai-flag colour blocks.",
    description:
      "Vintage-inspired main-event cover art with two fighters in yellow and purple trunks set against orange, green, and Thai-flag colour blocks. Sized from A4 to 30 × 40″, framed in black wood or shipped rolled; the graphic layout fits a bold accent wall in a home gym.",
    image: dualFighters,
    imagePath: "/posters/06-dual-fighters-orange-green.jpg",
    framedImage: dualFightersFramed,
    framedImagePath: "/posters/framed/dual-fighters.jpg",
    alt: "Original vintage-inspired fight-magazine artwork with two fighters in yellow and purple trunks against orange and green blocks.",
    onHero: false,
  },
  {
    id: "champion-green",
    number: "No. 07",
    series: "Magazine cover",
    title: "The Champion",
    thai: "ยอดมวย",
    place: "Thailand",
    date: "Champion",
    blurb:
      "Original vintage-inspired artwork framed as a fight-magazine cover — a belted champion in blue trunks against a forest-green field and rainbow arcs, with a kick exchange inset beside him.",
    description:
      "Vintage-inspired cover art showing a belted champion in blue trunks on a forest-green field with rainbow arcs and a kick exchange inset. Available A4 through 30 × 40″, framed or unframed; the single-fighter layout suits a narrow wall beside equipment or a desk.",
    image: championGreen,
    imagePath: "/posters/07-champion-green.jpg",
    framedImage: championGreenFramed,
    framedImagePath: "/posters/framed/champion-green.jpg",
    alt: "Original vintage-inspired fight-magazine artwork of a belted champion in blue trunks on a green ground with rainbow arcs and a fight inset.",
    onHero: false,
  },
];

/** Home splash wall only — catalog and PDPs include every poster in POSTERS. */
export const HERO_POSTERS: readonly Poster[] = POSTERS.filter(poster => poster.onHero !== false);

/** Width over height of a cover; the covers don't all share one shape. */
export const posterRatio = (poster: Poster) => poster.image.width / poster.image.height;

/** The framed photograph shows this one frame, so the alt says so and nothing more. */
export const framedAlt = (poster: Poster) => `${poster.title} poster in a black wood frame`;

export function priceFor(sizeId: SizeId, finishId: FinishId, frameId: FrameId): number {
  return PRICES[frameId]?.[sizeId]?.[finishId] ?? 0;
}

export function sizeFor(sizeId: SizeId): PrintSize {
  return SIZES.find(size => size.id === sizeId) ?? SIZES[0];
}

export function finishFor(finishId: FinishId): Finish {
  return FINISHES.find(finish => finish.id === finishId) ?? FINISHES[0];
}

export function frameFor(frameId: FrameId): FrameOption {
  return FRAMES.find(frame => frame.id === frameId) ?? FRAMES[0];
}

export function posterFor(posterId: string): Poster | undefined {
  return POSTERS.find(poster => poster.id === posterId);
}

export const posterPath = (poster: Poster) => `/poster/${poster.id}`;

/** The cheapest print across every size, finish and frame — the catalog's "From" price. */
export const FROM_PRICE = Math.min(
  ...SIZES.flatMap(size =>
    FRAMES.flatMap(frame => FINISHES.map(finish => priceFor(size.id, finish.id, frame.id))),
  ),
);

export const formatPrice = (amount: number) => `$${amount.toFixed(2)}`;
