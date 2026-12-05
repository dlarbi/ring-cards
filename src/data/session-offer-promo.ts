import { LANDERS, landerPath, type LanderConfig, type LanderSlug } from "./landers";

/** SessionStorage: which Phase 2 offer this tab promotes. */
export const SESSION_OFFER_PROMO_SLUG_KEY = "ring-cards.session-offer-promo.slug.v1";

/** SessionStorage: user dismissed the sticky bar for this tab. */
export const SESSION_OFFER_PROMO_DISMISS_KEY = "ring-cards.session-offer-promo.dismissed.v1";

export type SessionOfferPromoCopy = {
  slug: LanderSlug;
  offerId: string;
  href: string;
  title: string;
  cta: string;
};

const PROMO_COPY: Record<LanderSlug, { title: string; cta: string }> = {
  "13x19-classic": {
    title: "Ring Cards offer: 13 × 19″ Classic for $24.99",
    cta: "Shop the print",
  },
  "13x19-premium-framed": {
    title: "Ring Cards offer: Premium framed 13 × 19″ for $59.99",
    cta: "Shop framed",
  },
  "three-classic": {
    title: "Ring Cards offer: three Classic covers for $59",
    cta: "Shop the set",
  },
};

export function sessionOfferPromoFor(lander: LanderConfig): SessionOfferPromoCopy {
  const copy = PROMO_COPY[lander.slug];
  return {
    slug: lander.slug,
    offerId: lander.offerId,
    href: landerPath(lander),
    title: copy.title,
    cta: copy.cta,
  };
}

/** Pick one lander at random (caller persists the slug for the session). */
export function pickSessionOfferLander(random = Math.random): LanderConfig {
  const index = Math.floor(random() * LANDERS.length) % LANDERS.length;
  return LANDERS[index]!;
}

export function isSessionOfferPromoSuppressed(pathname: string | null): boolean {
  if (!pathname) return false;
  if (pathname === "/giveaway" || pathname.startsWith("/giveaway/")) return true;
  if (pathname === "/checkout" || pathname.startsWith("/checkout/")) return true;
  if (pathname === "/offers" || pathname.startsWith("/offers/")) return true;
  return false;
}
