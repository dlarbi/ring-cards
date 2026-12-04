import type { ShareImage } from "./site";

/** Public route for the framed-print giveaway landing page. */
export const GIVEAWAY_PATH = "/giveaway";

export const GIVEAWAY_TITLE = "Win a Framed Muay Thai Print";

export const GIVEAWAY_DESCRIPTION =
  "Enter your email for a chance to win a free 13 × 19″ framed Muay Thai print from Ring Cards. $69 value. United States and Canada only.";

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
