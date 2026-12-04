"use client";

import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import {
  GIVEAWAY_PATH,
  GIVEAWAY_PROMO_CTA,
  GIVEAWAY_PROMO_DISMISS_KEY,
  GIVEAWAY_PROMO_TITLE,
} from "@/data/giveaway";
import styles from "./shop.module.css";

const listeners = new Set<() => void>();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

function readDismissed(): boolean {
  try {
    return window.localStorage.getItem(GIVEAWAY_PROMO_DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

function dismissGiveawayPromo() {
  try {
    window.localStorage.setItem(GIVEAWAY_PROMO_DISMISS_KEY, "1");
  } catch {
    // Private browsing may refuse storage.
  }
  for (const listener of listeners) listener();
}

function isGiveawayRoute(pathname: string | null): boolean {
  if (!pathname) return false;
  return pathname === GIVEAWAY_PATH || pathname.startsWith(`${GIVEAWAY_PATH}/`);
}

export function GiveawayPromoBanner() {
  const pathname = usePathname();
  // SSR / first paint: treat as dismissed so the strip does not flash then vanish.
  const isDismissed = useSyncExternalStore(subscribe, readDismissed, () => true);

  if (isDismissed || isGiveawayRoute(pathname)) return null;

  return (
    <Banner
      status="info"
      container="section"
      className={styles.promoBanner}
      title={GIVEAWAY_PROMO_TITLE}
      isDismissable
      dismissLabel="Dismiss giveaway promo"
      onDismiss={dismissGiveawayPromo}
      endContent={<Button label={GIVEAWAY_PROMO_CTA} variant="secondary" size="sm" href={GIVEAWAY_PATH} />}
    />
  );
}
