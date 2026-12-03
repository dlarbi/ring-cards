"use client";

import { sendGAEvent } from "@next/third-parties/google";
import type { BagLine, Order, OrderLine, OrderTotals } from "@/data/checkout";
import {
  finishFor,
  frameFor,
  posterFor,
  priceFor,
  sizeFor,
  type FinishId,
  type FrameId,
  type SizeId,
} from "@/data/posters";
import { hasGaMeasurementId } from "./analytics-config";

const PURCHASE_SENT_PREFIX = "ring-cards.ga.purchase.";

type GaItem = {
  item_id: string;
  item_name: string;
  item_category?: string;
  item_variant?: string;
  price: number;
  quantity: number;
};

function variantLabel(sizeId: SizeId, finishId: FinishId, frameId: FrameId): string {
  return `${sizeFor(sizeId).label} · ${finishFor(finishId).label} · ${frameFor(frameId).label}`;
}

function itemFromLine(line: BagLine | OrderLine): GaItem {
  const poster = posterFor(line.posterId);
  const unitPrice =
    "unitPrice" in line ? line.unitPrice : priceFor(line.sizeId, line.finishId, line.frameId);
  return {
    item_id: line.posterId,
    item_name: poster?.title ?? line.posterId,
    item_category: poster?.series,
    item_variant: variantLabel(line.sizeId, line.finishId, line.frameId),
    price: unitPrice,
    quantity: line.quantity,
  };
}

/** No-ops until NEXT_PUBLIC_GA_MEASUREMENT_ID is set and the GA script has mounted. */
function track(event: string, params: Record<string, unknown>) {
  if (!hasGaMeasurementId() || typeof window === "undefined") return;
  sendGAEvent("event", event, params);
}

export function trackViewItemList(list: {
  listId: string;
  listName: string;
  items: { posterId: string; name: string; price: number }[];
}) {
  track("view_item_list", {
    item_list_id: list.listId,
    item_list_name: list.listName,
    items: list.items.map(item => ({
      item_id: item.posterId,
      item_name: item.name,
      price: item.price,
    })),
  });
}

export function trackViewItem(line: {
  posterId: string;
  sizeId: SizeId;
  finishId: FinishId;
  frameId: FrameId;
  quantity?: number;
}) {
  const item = itemFromLine({ ...line, quantity: line.quantity ?? 1 });
  track("view_item", {
    currency: "USD",
    value: item.price * item.quantity,
    items: [item],
  });
}

export function trackAddToCart(line: BagLine) {
  const item = itemFromLine(line);
  track("add_to_cart", {
    currency: "USD",
    value: item.price * item.quantity,
    items: [item],
  });
}

export function trackBeginCheckout(totals: OrderTotals) {
  track("begin_checkout", {
    currency: "USD",
    value: totals.total,
    items: totals.lines.map(itemFromLine),
  });
}

/** Fires once per order id per browser tab (covers inline pay + redirect recover). */
export function trackPurchase(order: Order) {
  if (!hasGaMeasurementId() || typeof window === "undefined") return;
  try {
    const key = `${PURCHASE_SENT_PREFIX}${order.id}`;
    if (window.sessionStorage.getItem(key)) return;
    window.sessionStorage.setItem(key, "1");
  } catch {
    // Private browsing may refuse storage; still send once this call.
  }
  track("purchase", {
    transaction_id: order.id,
    currency: "USD",
    value: order.total,
    shipping: order.shipping + order.handling,
    items: order.lines.map(itemFromLine),
  });
}
