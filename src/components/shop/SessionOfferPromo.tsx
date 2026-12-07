"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Button } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Icon } from "@astryxdesign/core/Icon";
import { Text } from "@astryxdesign/core/Text";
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
/** Picked once per full page load; survives client navigations, resets on refresh. */
let cachedPromo: SessionOfferPromoCopy | null = null;
let clearedLegacySlug = false;

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

function notify() {
  for (const listener of listeners) listener();
}

function clearLegacyStoredSlug() {
  if (clearedLegacySlug) return;
  clearedLegacySlug = true;
  try {
    window.sessionStorage.removeItem(SESSION_OFFER_PROMO_SLUG_KEY);
  } catch {
    // Private browsing may refuse storage.
  }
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
  if (cachedPromo) return cachedPromo;
  clearLegacyStoredSlug();
  cachedPromo = sessionOfferPromoFor(pickSessionOfferLander());
  return cachedPromo;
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
 * Floating session offer card. Random Phase 2 lander on each full page load;
 * same pick across client navigations until refresh. Hidden for the tab after dismiss.
 * Giveaway stays in the top masthead strip; this accent-red card docks at the bottom.
 * On phone PDPs it lifts above the sticky Add to bag bar via --sticky-buy-height.
 */
export function SessionOfferPromo() {
  const pathname = usePathname();
  const cardRef = useRef<HTMLElement | null>(null);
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

  // Publish footer clearance for the fixed card (+ float gap / safe area).
  // Do not MutationObserver html[style]: this effect writes --session-offer-height
  // there, which re-fired publish in a tight loop and could freeze desktop tabs.
  useEffect(() => {
    const root = document.documentElement;
    if (!visible) {
      root.style.removeProperty("--session-offer-height");
      return;
    }
    const node = cardRef.current;
    if (!node) return;

    const publish = () => {
      const rect = node.getBoundingClientRect();
      const stickyPx =
        parseFloat(getComputedStyle(root).getPropertyValue("--sticky-buy-height")) || 0;
      // Space from card top down to sticky-buy top (or the viewport bottom).
      const next = `${Math.max(0, Math.round(window.innerHeight - rect.top - stickyPx))}px`;
      if (root.style.getPropertyValue("--session-offer-height") === next) return;
      root.style.setProperty("--session-offer-height", next);
    };

    publish();
    const ro = new ResizeObserver(publish);
    ro.observe(node);
    window.addEventListener("resize", publish);
    // Sticky buy only toggles this attribute (not style), so this cannot self-loop.
    const mo = new MutationObserver(publish);
    mo.observe(root, { attributes: true, attributeFilter: ["data-pdp-sticky-buy"] });

    return () => {
      ro.disconnect();
      mo.disconnect();
      window.removeEventListener("resize", publish);
      root.style.removeProperty("--session-offer-height");
    };
  }, [visible]);

  if (!visible || !promo) return null;

  return (
    <VStack
      ref={cardRef}
      as="aside"
      className={styles.sessionOfferPromo}
      gap={3}
      padding={3}
      aria-label="Ring Cards offer"
    >
      <HStack gap={2} vAlign="start" justify="between">
        <HStack gap={2} vAlign="start" width="100%">
          {promo.thumbSrc ? (
            <Image
              src={promo.thumbSrc}
              alt={promo.thumbAlt ?? ""}
              width={56}
              height={70}
              className={styles.sessionOfferThumb}
            />
          ) : null}
          <VStack gap={0.5} width="100%">
            <Text type="label" size="xsm" weight="bold" color="inherit" className={styles.sessionOfferEyebrow}>
              {promo.eyebrow}
            </Text>
            <Text weight="semibold" color="inherit">
              {promo.title}
            </Text>
          </VStack>
        </HStack>
        <IconButton
          label="Dismiss offer promo"
          icon={<Icon icon="close" />}
          variant="ghost"
          size="sm"
          className={styles.sessionOfferDismiss}
          onClick={() => {
            trackPromoDismiss({ offerId: promo.offerId, slug: promo.slug });
            dismissPromo();
          }}
        />
      </HStack>
      <Button
        label={promo.cta}
        variant="secondary"
        size="sm"
        width="100%"
        href={promo.href}
        onClick={() => {
          trackPromoClick({ offerId: promo.offerId, slug: promo.slug });
        }}
      />
    </VStack>
  );
}
