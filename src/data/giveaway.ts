import type { ShareImage } from "./site";

/** Public route for the framed-print giveaway landing page. */
export const GIVEAWAY_PATH = "/giveaway";

export const GIVEAWAY_TITLE = "Win a Framed Muay Thai Print";

export const GIVEAWAY_DESCRIPTION =
  "Enter your email for a chance to win a free 13 × 19″ framed Muay Thai print from Ring Cards. $69 value. United States and Canada only.";

/** Versioned localStorage key so a later campaign can re-show after bumping the suffix. */
export const GIVEAWAY_PROMO_DISMISS_KEY = "ring-cards.promo-banner.giveaway.v1";

/** One-line sitewide promo strip (not shown on `/giveaway`). */
export const GIVEAWAY_PROMO_TITLE = "Free 13×19 framed print giveaway";

export const GIVEAWAY_PROMO_CTA = "Enter with your email";

/** Prize photo under `public/marketing/`. */
export const GIVEAWAY_PRIZE_IMAGE: ShareImage = {
  url: "/marketing/giveaway-prize-framed.jpg",
  width: 1122,
  height: 1402,
  alt: "Framed 13 × 19 Ring Cards Muay Thai print leaning on a yellow wall",
};

export type GiveawayEntryRequest = {
  email: string;
};

export type GiveawayEntryResponse = {
  status: "ready" | "failed";
  message: string;
};
