import { useMemo, useSyncExternalStore } from "react";
import type { Order } from "@/data/checkout";

const STORAGE_KEY = "ring-cards.last-order.v1";

/** The confirmation page reads the order back from here, so a reload keeps the receipt. */
export function saveLastOrder(order: Order) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(order));
  } catch {
    // Storage can be refused; the confirmation page then shows its empty state.
  }
}

function readStoredOrder(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

/** The last order placed on this device: undefined until the browser has been read, null when there is none. */
export function useLastOrder(): Order | null | undefined {
  const stored = useSyncExternalStore(subscribe, readStoredOrder, () => undefined);
  return useMemo(() => {
    if (stored === undefined) return undefined;
    try {
      const parsed = JSON.parse(stored ?? "null") as Order | null;
      return parsed && typeof parsed.id === "string" && Array.isArray(parsed.lines) ? parsed : null;
    } catch {
      return null;
    }
  }, [stored]);
}
