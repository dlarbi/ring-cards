import { LANDERS, landerPath, type LanderConfig, type LanderSlug } from "./landers";

/**
 * Legacy sessionStorage key for the promoted offer slug.
 * Offer pick is no longer persisted here: a full page load re-rolls among the
 * Phase 2 landers (module cache keeps the pick across client navigations).
 * Kept so older tabs can clear a stuck value if needed.
 */
export const SESSION_OFFER_PROMO_SLUG_KEY = "ring-cards.session-offer-promo.slug.v1";

/** SessionStorage: user dismissed the session offer card for this tab. */
export const SESSION_OFFER_PROMO_DISMISS_KEY = "ring-cards.session-offer-promo.dismissed.v1";

export type SessionOfferPromoCopy = {
  slug: LanderSlug;
  offerId: string;
  href: string;
  eyebrow: string;
  title: string;
  cta: string;
  /** Optional small product still (wall-mount hanger). */
  thumbSrc?: string;
  thumbAlt?: string;
};

const PROMO_COPY: Record<
  LanderSlug,
  { eyebrow: string; title: string; cta: string; thumbSrc?: string; thumbAlt?: string }
> = {
  "13x19-classic": {
    eyebrow: "Ring Cards offer",
    title: "13 × 19″ Classic unframed for $23.99",
    cta: "Shop the print",
  },
  "13x19-classic-wall-mount": {
    eyebrow: "Ring Cards offer",
    title: "13 × 19″ Classic, wall mounted, for $35.99",
    cta: "Shop wall mounted",
    thumbSrc: "/media/wall-mount-promo/wall-hang.jpg",
    thumbAlt: "Print hung with wooden magnetic wall mount bars",
  },
  "13x19-premium-framed": {
    eyebrow: "Ring Cards offer",
    title: "Premium framed 13 × 19″ for $59.99",
    cta: "Shop framed",
  },
  "three-classic": {
    eyebrow: "Ring Cards offer",
    title: "Three Classic covers for $56",
    cta: "Shop the set",
  },
};

export function sessionOfferPromoFor(lander: LanderConfig): SessionOfferPromoCopy {
  const copy = PROMO_COPY[lander.slug];
  return {
    slug: lander.slug,
    offerId: lander.offerId,
    href: landerPath(lander),
    eyebrow: copy.eyebrow,
    title: copy.title,
    cta: copy.cta,
    thumbSrc: copy.thumbSrc,
    thumbAlt: copy.thumbAlt,
  };
}

/** Pick one of the Phase 2 landers at random (caller may cache for this page load). */
export function pickSessionOfferLander(random: () => number = Math.random): LanderConfig {
  const n = LANDERS.length;
  const index = Math.floor(random() * n) % n;
  return LANDERS[index]!;
}

export function isSessionOfferPromoSuppressed(pathname: string | null): boolean {
  if (!pathname) return false;
  if (pathname === "/giveaway" || pathname.startsWith("/giveaway/")) return true;
  if (pathname === "/checkout" || pathname.startsWith("/checkout/")) return true;
  if (pathname === "/offers" || pathname.startsWith("/offers/")) return true;
  if (pathname === "/products" || pathname.startsWith("/products/")) return true;
  return false;
}
