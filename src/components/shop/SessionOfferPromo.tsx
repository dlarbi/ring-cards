"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { landerFor } from "@/data/landers";
import {
  SESSION_OFFER_PROMO_DISMISS_KEY,
  SESSION_OFFER_PROMO_SLUG_KEY,
  isSessionOfferPromoSuppressed,
  pickSessionOfferLander,
  sessionOfferPromoFor,
  type SessionOfferPromoCopy,
} from "@/data/session-offer-promo";
import { trackPromoClick, trackPromoDismiss, trackPromoView } from "@/lib/analytics";
import styles from "./shop.module.css";

const listeners = new Set<() => void>();

/** Cached client snapshot so useSyncExternalStore does not loop on new objects. */
let cachedDismissed: boolean | null = null;
let cachedPromo: SessionOfferPromoCopy | null = null;
let cachedPromoSlug: string | null = null;

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

function notify() {
  for (const listener of listeners) listener();
}

function readDismissed(): boolean {
  try {
    const next = window.sessionStorage.getItem(SESSION_OFFER_PROMO_DISMISS_KEY) === "1";
    if (cachedDismissed === next) return cachedDismissed;
    cachedDismissed = next;
    return next;
  } catch {
    cachedDismissed = false;
    return false;
  }
}

function readOrPickPromo(): SessionOfferPromoCopy | null {
  try {
    const stored = window.sessionStorage.getItem(SESSION_OFFER_PROMO_SLUG_KEY);
    if (stored && cachedPromo && cachedPromoSlug === stored) {
      return cachedPromo;
    }
    if (stored) {
      const lander = landerFor(stored);
      if (lander) {
        cachedPromoSlug = stored;
        cachedPromo = sessionOfferPromoFor(lander);
        return cachedPromo;
      }
    }
    const picked = pickSessionOfferLander();
    window.sessionStorage.setItem(SESSION_OFFER_PROMO_SLUG_KEY, picked.slug);
    cachedPromoSlug = picked.slug;
    cachedPromo = sessionOfferPromoFor(picked);
    return cachedPromo;
  } catch {
    if (cachedPromo) return cachedPromo;
    cachedPromo = sessionOfferPromoFor(pickSessionOfferLander());
    cachedPromoSlug = cachedPromo.slug;
    return cachedPromo;
  }
}

function dismissPromo() {
  try {
    window.sessionStorage.setItem(SESSION_OFFER_PROMO_DISMISS_KEY, "1");
  } catch {
    // Private browsing may refuse storage.
  }
  cachedDismissed = true;
  notify();
}

/**
 * Sticky bottom offer bar. Shown once per browser tab until dismissed.
 * Giveaway stays in the top masthead; this bar stays at the bottom so they do not stack.
 * On phone PDPs it lifts above the sticky Add to bag bar via --sticky-buy-height.
 */
export function SessionOfferPromo() {
  const pathname = usePathname();
  const viewedRef = useRef(false);
  // SSR / first paint: hide until session state is known (avoids flash then vanish).
  const isDismissed = useSyncExternalStore(subscribe, readDismissed, () => true);
  const promo = useSyncExternalStore(subscribe, readOrPickPromo, () => null);

  const suppressed = isSessionOfferPromoSuppressed(pathname);
  const visible = !isDismissed && !suppressed && promo != null;

  useEffect(() => {
    if (!visible || !promo || viewedRef.current) return;
    viewedRef.current = true;
    trackPromoView({ offerId: promo.offerId, slug: promo.slug });
  }, [visible, promo]);

  // Publish bar height so .page can pad the footer clear of the fixed strip.
  useEffect(() => {
    const root = document.documentElement;
    if (!visible) {
      root.style.removeProperty("--session-offer-height");
      return;
    }
    const node = document.querySelector(`.${styles.sessionOfferPromo}`) as HTMLElement | null;
    if (!node) return;
    const publish = () => {
      root.style.setProperty("--session-offer-height", `${node.offsetHeight}px`);
    };
    publish();
    const ro = new ResizeObserver(publish);
    ro.observe(node);
    return () => {
      ro.disconnect();
      root.style.removeProperty("--session-offer-height");
    };
  }, [visible]);

  if (!visible || !promo) return null;

  return (
    <Banner
      status="info"
      container="section"
      className={styles.sessionOfferPromo}
      title={promo.title}
      isDismissable
      dismissLabel="Dismiss offer promo"
      onDismiss={() => {
        trackPromoDismiss({ offerId: promo.offerId, slug: promo.slug });
        dismissPromo();
      }}
      endContent={
        <Button
          label={promo.cta}
          variant="secondary"
          size="sm"
          href={promo.href}
          onClick={() => {
            trackPromoClick({ offerId: promo.offerId, slug: promo.slug });
          }}
        />
      }
    />
  );
}
