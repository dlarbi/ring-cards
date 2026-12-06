import type { StaticImageData } from "next/image";

import rungritThongnoi from "../../public/posters/01-boxing-1974.jpg";
import kickline91 from "../../public/posters/15-kickline-91.jpg";
import phetsakJo from "../../public/posters/02-phetsak-jo-1986.jpg";
import sixFour from "../../public/posters/04-six-four-1993.jpg";
import saengsakJaoruean from "../../public/posters/03-saengsak-jaoruean-1993.jpg";
import saranyodSaransak from "../../public/posters/05-fighter-195.jpg";
import kickwave91 from "../../public/posters/14-kickwave-91.jpg";
import samsonRoiEt from "../../public/posters/17-samson-roi-et.jpg";
import dualFighters from "../../public/posters/06-dual-fighters-orange-green.jpg";
import sangmaneePhetsuphan from "../../public/posters/18-sangmanee-phetsuphan.jpg";
import championGreen from "../../public/posters/07-champion-green.jpg";
import ringShot94 from "../../public/posters/16-ring-shot-94.jpg";
import champMuay162 from "../../public/posters/08-champ-muay-162.jpg";
import yodMuay186 from "../../public/posters/09-yod-muay-186.jpg";
import muayThai28 from "../../public/posters/12-muay-thai-28.jpg";
import champ23 from "../../public/posters/11-champ-23.jpg";
import muayThai158 from "../../public/posters/10-muay-thai-158.jpg";
import phapMuay32 from "../../public/posters/13-phap-muay-32.jpg";
import boxing1974Framed from "../../public/posters/framed/boxing-1974.jpg";
import kickline91Framed from "../../public/posters/framed/kickline-91.jpg";
import phetsakJoFramed from "../../public/posters/framed/phetsak-jo-1986.jpg";
import sixFourFramed from "../../public/posters/framed/six-four-1993.jpg";
import saengsakJaorueanFramed from "../../public/posters/framed/saengsak-jaoruean-1993.jpg";
import fighter195Framed from "../../public/posters/framed/fighter-195.jpg";
import kickwave91Framed from "../../public/posters/framed/kickwave-91.jpg";
import samsonRoiEtFramed from "../../public/posters/framed/samson-roi-et.jpg";
import dualFightersFramed from "../../public/posters/framed/dual-fighters.jpg";
import sangmaneePhetsuphanFramed from "../../public/posters/framed/sangmanee-phetsuphan.jpg";
import championGreenFramed from "../../public/posters/framed/champion-green.jpg";
import ringShot94Framed from "../../public/posters/framed/ring-shot-94.jpg";
import champMuay162Framed from "../../public/posters/framed/champ-muay-162.jpg";
import yodMuay186Framed from "../../public/posters/framed/yod-muay-186.jpg";
import muayThai28Framed from "../../public/posters/framed/muay-thai-28.jpg";
import champ23Framed from "../../public/posters/framed/champ-23.jpg";
import muayThai158Framed from "../../public/posters/framed/muay-thai-158.jpg";
import phapMuay32Framed from "../../public/posters/framed/phap-muay-32.jpg";

export type SizeId = "a4" | "s13x19" | "a2" | "a1" | "s30x40";

export type PrintSize = {
  id: SizeId;
  label: string;
  metric: string;
  imperial: string;
};

export const SIZES: readonly PrintSize[] = [
  { id: "a4", label: "A4", metric: "21 × 29.7 cm", imperial: "8.3 × 11.7 in" },
  { id: "s13x19", label: "13 × 19″", metric: "33 × 48.3 cm", imperial: "13 × 19 in" },
  { id: "a2", label: "A2", metric: "42 × 59.4 cm", imperial: "16.5 × 23.4 in" },
  { id: "a1", label: "A1", metric: "59.4 × 84.1 cm", imperial: "23.4 × 33.1 in" },
  { id: "s30x40", label: '30 × 40″', metric: "76.2 × 101.6 cm", imperial: "30 × 40 in" },
];

/** Generic PDP / size-sheet entry: A4 Classic unframed (finish and frame defaults stay classic / unframed). */
export const DEFAULT_SIZE: SizeId = "a4";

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

export type FrameId = "unframed" | "framed" | "wall_mount";

export type FrameOption = {
  id: FrameId;
  label: string;
  description: string;
};

/** PDP, feeds, and variant URLs: black wood frame or rolled print only. */
export const CATALOG_FRAMES: readonly FrameOption[] = [
  { id: "unframed", label: "Unframed", description: "Rolled in a tube" },
  { id: "framed", label: "Framed", description: "Black wood frame, ready to hang" },
];

/**
 * All frame ids the bag and checkout understand.
 * `wall_mount` is the wooden magnetic hanger bundle on the 13×19 Classic promo lander only.
 */
export const FRAMES: readonly FrameOption[] = [
  ...CATALOG_FRAMES,
  {
    id: "wall_mount",
    label: "Wall mount",
    description: "Wooden magnetic hanger bars, ready to hang",
  },
];

export const DEFAULT_FRAME: FrameId = "unframed";

// Prices in USD by frame → size → finish.
// Unframed Classic ≈ Gelato non-discounted print COGS + ~$15–30 (margin grows with size);
// A4 unframed retail kept. Framed print retail unchanged unless a later pass asks.
// Wall mount: promo lander bundle = unframed + $12 (13×19 Classic is the live offer).
// Math: docs/price-matrix.md · internal/unframed-shipping-price-cut.md
const PRICES: Record<FrameId, Record<SizeId, Record<FinishId, number>>> = {
  unframed: {
    a4: { classic: 14.99, premium: 19.99 },
    s13x19: { classic: 23.99, premium: 31.99 },
    a2: { classic: 29.99, premium: 44.99 },
    a1: { classic: 37.99, premium: 54.99 },
    s30x40: { classic: 45.99, premium: 64.99 },
  },
  framed: {
    a4: { classic: 34.99, premium: 39.99 },
    s13x19: { classic: 49.99, premium: 59.99 },
    a2: { classic: 71.99, premium: 96.99 },
    a1: { classic: 91.99, premium: 121.99 },
    s30x40: { classic: 108.99, premium: 148.99 },
  },
  wall_mount: {
    a4: { classic: 26.99, premium: 31.99 },
    s13x19: { classic: 35.99, premium: 43.99 },
    a2: { classic: 41.99, premium: 56.99 },
    a1: { classic: 49.99, premium: 66.99 },
    s30x40: { classic: 57.99, premium: 76.99 },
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
      "Original vintage-inspired artwork styled as a weekly fight-magazine cover, issue 91, Thursday 19 September 2517 (1974). Rungrit in red trunks and Thongnoi in yellow square up in front of the ropes, with four more fighters around them.",
    description:
      "Vintage-inspired artwork styled after a 1970s Thai weekly fight magazine: Rungrit and Thongnoi square up between the ropes while four more fighters ring the cover. Order from A4 to 30 × 40″, framed in black wood or unframed; it suits a home office, training corner, or hallway wall.",
    image: rungritThongnoi,
    imagePath: "/posters/01-boxing-1974.jpg",
    framedImage: boxing1974Framed,
    framedImagePath: "/posters/framed/boxing-1974.jpg",
    alt: "Original vintage-inspired fight-magazine artwork: two fighters in red and yellow trunks in front of the ring ropes, with four more fighters' portraits around them.",
  },
  {
    id: "kickline-91",
    number: "No. 02",
    series: "Magazine cover",
    title: "Kickline 91",
    thai: "พ.ศ. 2534",
    place: "Thailand",
    date: "1991",
    blurb:
      "Original vintage-inspired artwork styled as a 1991 fight-magazine cover: a fighter in red trunks lands a high roundhouse kick on an opponent in blue trunks between the ropes.",
    description:
      "Vintage-inspired artwork in the look of an early-1990s fight weekly: a high kick lands in the ring on a 1991 cover, red trunks against blue. Order from A4 to 30 × 40″, framed in black wood or unframed; the kick exchange suits a home gym or studio wall beside the heavy bag.",
    image: kickline91,
    imagePath: "/posters/15-kickline-91.jpg",
    framedImage: kickline91Framed,
    framedImagePath: "/posters/framed/kickline-91.jpg",
    alt: "Original vintage-inspired fight-magazine artwork of a high roundhouse kick between two fighters in red and blue trunks.",
  },
  {
    id: "phetsak-jo-1986",
    number: "No. 03",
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
    onHero: false,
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
      "Vintage-inspired artwork laid out like a 1990s magazine special issue with six belted champions across the top and four Thai fighters with medals below. Prints run from A4 to 30 × 40″ with optional black wood framing; the stacked portraits work above a bag-work area or a wide gym wall.",
    image: sixFour,
    imagePath: "/posters/04-six-four-1993.jpg",
    framedImage: sixFourFramed,
    framedImagePath: "/posters/framed/six-four-1993.jpg",
    alt: "Original vintage-inspired fight-magazine artwork with six belted champions above and four Thai fighters holding medals below.",
  },
  {
    id: "saengsak-jaoruean-1993",
    number: "No. 05",
    series: "Magazine cover",
    title: "Saengsak vs Jaoruean",
    thai: "พ.ศ. 2536",
    place: "Bangkok, Thailand",
    date: "1993",
    blurb:
      "Original vintage-inspired artwork styled as issue 416: Saengsak and Jaoruean as a bantamweight title bout, Sunday 15 August 2536 (1993), with five more fighters along the bottom.",
    description:
      "Vintage-inspired artwork styled after early-1990s Thai fight weeklies: Saengsak and Jaoruean face off on a pink ground with a golden Buddha between them and five more fighters along the bottom. Choose A4 to 30 × 40″, framed or rolled; the bold colour reads well on a living-room or studio wall.",
    image: saengsakJaoruean,
    imagePath: "/posters/03-saengsak-jaoruean-1993.jpg",
    framedImage: saengsakJaorueanFramed,
    framedImagePath: "/posters/framed/saengsak-jaoruean-1993.jpg",
    alt: "Original vintage-inspired pink fight-magazine artwork with Saengsak and Jaoruean in garlands either side of a golden Buddha.",
    onHero: false,
  },
  {
    id: "fighter-195",
    number: "No. 06",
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
    onHero: false,
  },
  {
    id: "kickwave-91",
    number: "No. 07",
    series: "Magazine cover",
    title: "Petchudon Victory",
    thai: "ฉบับที่ 27",
    place: "Thailand",
    date: "15 March 1991",
    blurb:
      "Original vintage-inspired artwork styled as issue 27, dated 15 March 2534 (1991): Petchudon in red trunks raises a gloved fist in the ring, with a high-kick inset and a corner cut beside him.",
    description:
      "Vintage-inspired artwork in the look of an early-1990s fight weekly: Petchudon stands in a victory pose in red trunks on issue 27, dated 15 March 1991, with a roundhouse-kick inset and a cornerman scene. Order from A4 to 30 × 40″, framed in black wood or unframed; the single-fighter layout suits a hallway or living-room wall.",
    image: kickwave91,
    imagePath: "/posters/14-kickwave-91.jpg",
    framedImage: kickwave91Framed,
    framedImagePath: "/posters/framed/kickwave-91.jpg",
    alt: "Original vintage-inspired fight-magazine artwork of a fighter in red trunks raising a fist in the ring, with a high-kick inset.",
    onHero: false,
  },
  {
    id: "samson-roi-et",
    number: "No. 08",
    series: "Magazine cover",
    title: "Samson Roi Et",
    thai: "ฉบับที่ 619",
    place: "Roi Et, Thailand",
    date: "Issue 619",
    blurb:
      "Original vintage-inspired artwork styled as issue 619: Samson Roi Et stands in the ring in red trunks and black gloves with a floral garland, and a knee-strike inset sits beside him.",
    description:
      "Vintage-inspired artwork in the look of a Thai fight weekly: Samson Roi Et faces the camera between the ropes on issue 619, red trunks, black gloves, and a floral garland, with a knee exchange inset. Order from A4 to 30 × 40″, framed in black wood or unframed; the single-fighter portrait suits a hallway or living-room wall.",
    image: samsonRoiEt,
    imagePath: "/posters/17-samson-roi-et.jpg",
    framedImage: samsonRoiEtFramed,
    framedImagePath: "/posters/framed/samson-roi-et.jpg",
    alt: "Original vintage-inspired fight-magazine artwork of Samson Roi Et in red trunks and a floral garland in the ring, with a knee-strike inset.",
    onHero: false,
  },
  {
    id: "dual-fighters",
    number: "No. 09",
    series: "Magazine cover",
    title: "Main Event",
    thai: "คู่เอก",
    place: "Thailand",
    date: "Main event",
    blurb:
      "Original vintage-inspired artwork framed as a fight-magazine main-event cover with two fighters in yellow and purple trunks against orange, green and Thai-flag colour blocks.",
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
    id: "sangmanee-phetsuphan",
    number: "No. 10",
    series: "Magazine cover",
    title: "Sangmanee vs Phetsuphan",
    thai: "ฉบับที่ 137",
    place: "Bangkok, Thailand",
    date: "Issue 137",
    blurb:
      "Original vintage-inspired artwork styled as issue 137 of a weekly fight magazine: Sangmanee and Phetsuphan stand between the ropes in blue and red gloves with matching floral garlands.",
    description:
      "Vintage-inspired artwork in the look of a Thai fight weekly: Sangmanee and Phetsuphan face the camera on issue 137, blue gloves against red, both wearing yellow floral garlands with pink ribbons. Order from A4 to 30 × 40″, framed in black wood or unframed; the dual portrait suits a hallway or living-room wall.",
    image: sangmaneePhetsuphan,
    imagePath: "/posters/18-sangmanee-phetsuphan.jpg",
    framedImage: sangmaneePhetsuphanFramed,
    framedImagePath: "/posters/framed/sangmanee-phetsuphan.jpg",
    alt: "Original vintage-inspired fight-magazine artwork of Sangmanee and Phetsuphan in blue and red gloves with floral garlands between the ropes.",
    onHero: false,
  },
  {
    id: "champion-green",
    number: "No. 11",
    series: "Magazine cover",
    title: "The Champion",
    thai: "ยอดมวย",
    place: "Thailand",
    date: "Champion",
    blurb:
      "Original vintage-inspired artwork framed as a fight-magazine cover with a belted champion in blue trunks against a forest-green field and rainbow arcs, with a kick exchange inset beside him.",
    description:
      "Vintage-inspired cover art showing a belted champion in blue trunks on a forest-green field with rainbow arcs and a kick exchange inset. Available A4 through 30 × 40″, framed or unframed; the single-fighter layout suits a narrow wall beside equipment or a desk.",
    image: championGreen,
    imagePath: "/posters/07-champion-green.jpg",
    framedImage: championGreenFramed,
    framedImagePath: "/posters/framed/champion-green.jpg",
    alt: "Original vintage-inspired fight-magazine artwork of a belted champion in blue trunks on a green ground with rainbow arcs and a fight inset.",
  },
  {
    id: "ring-shot-94",
    number: "No. 12",
    series: "Magazine cover",
    title: "Isan High Kick",
    thai: "ฉบับที่ 12",
    place: "Isan, Thailand",
    date: "Issue 12",
    blurb:
      "Original vintage-inspired artwork styled as issue 12: a high roundhouse kick lands in the ring, with an Isan headline across the lower third.",
    description:
      "Vintage-inspired artwork laid out like a 1994 fight monthly: a high kick between the ropes on issue 12, with an Isan headline below. Sized from A4 to 30 × 40″, framed in black wood or shipped rolled; the kick exchange suits a home gym or studio wall beside the heavy bag.",
    image: ringShot94,
    imagePath: "/posters/16-ring-shot-94.jpg",
    framedImage: ringShot94Framed,
    framedImagePath: "/posters/framed/ring-shot-94.jpg",
    alt: "Original vintage-inspired fight-magazine artwork of a high roundhouse kick in the ring with a Thai headline below.",
    onHero: false,
  },
  {
    id: "champ-muay-162",
    number: "No. 13",
    series: "Magazine cover",
    title: "Camp & Champion",
    thai: "ฉบับที่ 162",
    place: "Thailand",
    date: "Issue 162",
    blurb:
      "Original vintage-inspired artwork styled as issue 162: a gym crew in gloves and shorts around a trainer, a belted champion in red gloves below, and a knee strike inset.",
    description:
      "Vintage-inspired artwork in the tone of a 1980s fight weekly, with a camp group photo, a decorated champion in red gloves, and a two-fighter knee exchange inset on issue 162. Order from A4 to 30 × 40″, framed in black wood or unframed; suits a home gym corner or hallway.",
    image: champMuay162,
    imagePath: "/posters/08-champ-muay-162.jpg",
    framedImage: champMuay162Framed,
    framedImagePath: "/posters/framed/champ-muay-162.jpg",
    alt: "Original vintage-inspired fight-magazine artwork with a gym crew, a belted champion in red gloves, and a knee-strike inset.",
  },
  {
    id: "yod-muay-186",
    number: "No. 14",
    series: "Magazine cover",
    title: "Knee & Camp",
    thai: "ฉบับที่ 186",
    place: "Thailand",
    date: "Issue 186",
    blurb:
      "Original vintage-inspired artwork styled as issue 186: two fighters trade a high knee in the ring, a champion wears a belt and red gloves below, and a camp crew poses in front of a wooden gym.",
    description:
      "Vintage-inspired artwork styled after a saturated fight-weekly cover: a ring knee strike up top, a belted portrait and training-camp group below, and circular fighter insets on issue 186. Available framed or unframed from A4 through 30 × 40″; strong colour for a studio or bag-work wall.",
    image: yodMuay186,
    imagePath: "/posters/09-yod-muay-186.jpg",
    framedImage: yodMuay186Framed,
    framedImagePath: "/posters/framed/yod-muay-186.jpg",
    alt: "Original vintage-inspired fight-magazine artwork with a high knee strike, a belted fighter portrait, and a gym crew photo.",
    onHero: false,
  },
  {
    id: "muay-thai-28",
    number: "No. 15",
    series: "Magazine cover",
    title: "Training Portrait",
    thai: "ฉบับที่ 28",
    place: "Thailand",
    date: "Issue 28",
    blurb:
      "Original vintage-inspired artwork styled as issue 28: a sweat-soaked fighter in red gloves and blue trunks sits in an open-air camp beside a heavy bag, with two black-and-white action insets along the sidebar.",
    description:
      "Vintage-inspired training-camp cover art: a seated fighter portrait in red gloves and blue trunks, patterned armbands, and a punching bag behind him, plus two action shots in a green sidebar on issue 28. Order framed or unframed from A4 to 30 × 40″; fits a desk nook or locker-room wall.",
    image: muayThai28,
    imagePath: "/posters/12-muay-thai-28.jpg",
    framedImage: muayThai28Framed,
    framedImagePath: "/posters/framed/muay-thai-28.jpg",
    alt: "Original vintage-inspired fight-magazine artwork with a seated fighter in red gloves at an outdoor camp and sidebar action photos.",
    onHero: false,
  },
  {
    id: "champ-23",
    number: "No. 16",
    series: "Magazine cover",
    title: "Belt & Exchange",
    thai: "ฉบับที่ 23",
    place: "Thailand",
    date: "Issue 23",
    blurb:
      "Original vintage-inspired artwork styled as issue 23: two fighters trade punches in the ring, a champion in black gloves wears a trophy belt up front, and a kick exchange fills a bottom inset.",
    description:
      "Vintage-inspired artwork laid out like an early fight weekly: ring punches across the top, a trophy-belted champion in the foreground, and a blue-red kick inset along the bottom on issue 23. Prints run A4 through 30 × 40″ with optional black wood framing; good above a heavy bag or sofa wall.",
    image: champ23,
    imagePath: "/posters/11-champ-23.jpg",
    framedImage: champ23Framed,
    framedImagePath: "/posters/framed/champ-23.jpg",
    alt: "Original vintage-inspired fight-magazine artwork with a ring punch exchange, a trophy-belted champion, and a kick inset.",
    onHero: false,
  },
  {
    id: "muay-thai-158",
    number: "No. 17",
    series: "Magazine cover",
    title: "Green Belt Champion",
    thai: "ฉบับที่ 158",
    place: "Thailand",
    date: "Issue 158",
    blurb:
      "Original vintage-inspired artwork styled as issue 158: a belted fighter in green shorts and black gloves, a roundhouse kick inset, and a circular portrait on a field of green and yellow.",
    description:
      "Vintage-inspired artwork built around a single champion in green shorts with a gold belt, plus a ring kick inset and a small headshot on issue 158. Choose A4 to 30 × 40″, framed or rolled; the green ground reads cleanly on a narrow wall beside equipment.",
    image: muayThai158,
    imagePath: "/posters/10-muay-thai-158.jpg",
    framedImage: muayThai158Framed,
    framedImagePath: "/posters/framed/muay-thai-158.jpg",
    alt: "Original vintage-inspired fight-magazine artwork of a belted fighter in green shorts, with a roundhouse-kick inset.",
    onHero: false,
  },
  {
    id: "phap-muay-32",
    number: "No. 18",
    series: "Magazine cover",
    title: "Champions & Trophy",
    thai: "ฉบับที่ 32",
    place: "Thailand",
    date: "Issue 32",
    blurb:
      "Original vintage-inspired artwork styled as issue 32: two fighters in red and green trunks pose inside the ropes on either side of a tall gold trophy, with wooden gym walls behind them.",
    description:
      "Vintage-inspired cover art with two champions flanking a ribboned gold trophy between the ropes on issue 32, red gloves on one side and blue on the other. Sized from A4 to 30 × 40″, framed in black wood or shipped rolled; the symmetrical layout suits a centered living-room or gym entry wall.",
    image: phapMuay32,
    imagePath: "/posters/13-phap-muay-32.jpg",
    framedImage: phapMuay32Framed,
    framedImagePath: "/posters/framed/phap-muay-32.jpg",
    alt: "Original vintage-inspired fight-magazine artwork with two fighters in gloves posing beside a gold trophy in a ring.",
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

/** The cheapest print across every catalog size, finish and frame — the catalog's "From" price. */
export const FROM_PRICE = Math.min(
  ...SIZES.flatMap(size =>
    CATALOG_FRAMES.flatMap(frame => FINISHES.map(finish => priceFor(size.id, finish.id, frame.id))),
  ),
);

export const formatPrice = (amount: number) => `$${amount.toFixed(2)}`;
