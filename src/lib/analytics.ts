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

export type TrafficType = "commercial" | "giveaway";

type GaItem = {
  item_id: string;
  item_name: string;
  item_category?: string;
  item_variant?: string;
  item_list_id?: string;
  price: number;
  quantity: number;
};

type TrackContext = {
  trafficType?: TrafficType;
  offerId?: string;
};

function variantLabel(sizeId: SizeId, finishId: FinishId, frameId: FrameId): string {
  return `${sizeFor(sizeId).label} · ${finishFor(finishId).label} · ${frameFor(frameId).label}`;
}

function itemFromLine(line: BagLine | OrderLine, listId?: string): GaItem {
  const poster = posterFor(line.posterId);
  const unitPrice =
    "unitPrice" in line ? line.unitPrice : priceFor(line.sizeId, line.finishId, line.frameId);
  return {
    item_id: line.posterId,
    item_name: poster?.title ?? line.posterId,
    item_category: poster?.series,
    item_variant: variantLabel(line.sizeId, line.finishId, line.frameId),
    item_list_id: listId,
    price: unitPrice,
    quantity: line.quantity,
  };
}

function withContext(params: Record<string, unknown>, context?: TrackContext) {
  return {
    ...params,
    traffic_type: context?.trafficType ?? "commercial",
    ...(context?.offerId ? { offer_id: context.offerId } : {}),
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
    traffic_type: "commercial",
    item_list_id: list.listId,
    item_list_name: list.listName,
    items: list.items.map(item => ({
      item_id: item.posterId,
      item_name: item.name,
      price: item.price,
    })),
  });
}

export function trackViewItem(
  line: {
    posterId: string;
    sizeId: SizeId;
    finishId: FinishId;
    frameId: FrameId;
    quantity?: number;
  },
  context?: TrackContext,
) {
  const item = itemFromLine({ ...line, quantity: line.quantity ?? 1 });
  track(
    "view_item",
    withContext(
      {
        currency: "USD",
        value: item.price * item.quantity,
        items: [item],
      },
      context,
    ),
  );
}

/** Variant / cover change on a lander or PDP. Does not fire add_to_cart. */
export function trackSelectItem(
  line: {
    posterId: string;
    sizeId: SizeId;
    finishId: FinishId;
    frameId: FrameId;
  },
  context?: TrackContext & { listId?: string; listName?: string },
) {
  const item = itemFromLine({ ...line, quantity: 1 }, context?.listId);
  track(
    "select_item",
    withContext(
      {
        item_list_id: context?.listId,
        item_list_name: context?.listName,
        items: [item],
      },
      context,
    ),
  );
}

export function trackOfferView(offer: {
  offerId: string;
  slug: string;
  value: number;
  items: BagLine[];
}) {
  track(
    "offer_view",
    withContext(
      {
        currency: "USD",
        value: offer.value,
        offer_slug: offer.slug,
        items: offer.items.map(line => itemFromLine(line, offer.offerId)),
      },
      { trafficType: "commercial", offerId: offer.offerId },
    ),
  );
}

export function trackAddToCart(line: BagLine, context?: TrackContext) {
  const item = itemFromLine(line);
  track(
    "add_to_cart",
    withContext(
      {
        currency: "USD",
        value: item.price * item.quantity,
        items: [item],
      },
      context,
    ),
  );
}

export function trackAddToCartLines(lines: BagLine[], value: number, context?: TrackContext) {
  track(
    "add_to_cart",
    withContext(
      {
        currency: "USD",
        value,
        items: lines.map(line => itemFromLine(line, context?.offerId)),
      },
      context,
    ),
  );
}

export function trackBeginCheckout(totals: OrderTotals, context?: TrackContext) {
  track(
    "begin_checkout",
    withContext(
      {
        currency: "USD",
        value: totals.total,
        items: totals.lines.map(line => itemFromLine(line)),
      },
      context,
    ),
  );
}

/**
 * First interaction with the checkout address / shipping fields on this visit.
 * Callers fire once (ref); not the GA4 automatic `form_start` event.
 */
export function trackCheckoutFormStart(totals: OrderTotals, context?: TrackContext) {
  track(
    "checkout_form_start",
    withContext(
      {
        currency: "USD",
        value: totals.total,
        items: totals.lines.map(line => itemFromLine(line)),
      },
      context,
    ),
  );
}

export function trackAddShippingInfo(totals: OrderTotals, context?: TrackContext) {
  track(
    "add_shipping_info",
    withContext(
      {
        currency: "USD",
        value: totals.total,
        shipping_tier: "standard",
        items: totals.lines.map(line => itemFromLine(line)),
      },
      context,
    ),
  );
}

export function trackAddPaymentInfo(totals: OrderTotals, context?: TrackContext) {
  track(
    "add_payment_info",
    withContext(
      {
        currency: "USD",
        value: totals.total,
        payment_type: "card",
        items: totals.lines.map(line => itemFromLine(line)),
      },
      context,
    ),
  );
}

export function trackCheckoutError(message: string, context?: TrackContext) {
  track(
    "checkout_error",
    withContext(
      {
        error_message: message.slice(0, 120),
      },
      context,
    ),
  );
}

export function trackAbandonSurvey(payload: {
  reason: string;
  offerId?: string;
  path?: string;
}) {
  track(
    "checkout_abandon_survey",
    withContext(
      {
        abandon_reason: payload.reason,
        page_path: payload.path,
      },
      { trafficType: "commercial", offerId: payload.offerId },
    ),
  );
}

export function trackGiveawayView() {
  track("giveaway_view", { traffic_type: "giveaway" });
}

export function trackGiveawaySubmit() {
  track("giveaway_submit", { traffic_type: "giveaway" });
}

const PROMO_GA_PREFIX = "ring-cards.ga.session-offer-promo.";

function oncePerSession(eventKey: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    const key = `${PROMO_GA_PREFIX}${eventKey}`;
    if (window.sessionStorage.getItem(key)) return false;
    window.sessionStorage.setItem(key, "1");
    return true;
  } catch {
    // Private browsing may refuse storage; still allow one fire this call.
    return true;
  }
}

/** Sitewide Phase 2 offer bar: once per event name + offer per session. */
export function trackPromoView(offer: { offerId: string; slug: string }) {
  if (!oncePerSession(`view.${offer.offerId}`)) return;
  track(
    "promo_view",
    withContext(
      {
        offer_slug: offer.slug,
        creative_slot: "session_sticky_bar",
      },
      { trafficType: "commercial", offerId: offer.offerId },
    ),
  );
}

export function trackPromoClick(offer: { offerId: string; slug: string }) {
  if (!oncePerSession(`click.${offer.offerId}`)) return;
  track(
    "promo_click",
    withContext(
      {
        offer_slug: offer.slug,
        creative_slot: "session_sticky_bar",
      },
      { trafficType: "commercial", offerId: offer.offerId },
    ),
  );
}

export function trackPromoDismiss(offer: { offerId: string; slug: string }) {
  if (!oncePerSession(`dismiss.${offer.offerId}`)) return;
  track(
    "promo_dismiss",
    withContext(
      {
        offer_slug: offer.slug,
        creative_slot: "session_sticky_bar",
      },
      { trafficType: "commercial", offerId: offer.offerId },
    ),
  );
}

/** Fires once per order id per browser tab (covers inline pay + redirect recover). */
export function trackPurchase(order: Order, context?: TrackContext) {
  if (!hasGaMeasurementId() || typeof window === "undefined") return;
  try {
    const key = `${PURCHASE_SENT_PREFIX}${order.id}`;
    if (window.sessionStorage.getItem(key)) return;
    window.sessionStorage.setItem(key, "1");
  } catch {
    // Private browsing may refuse storage; still send once this call.
  }
  track(
    "purchase",
    withContext(
      {
        transaction_id: order.id,
        currency: "USD",
        value: order.total,
        shipping: order.shipping + order.handling,
        items: order.lines.map(line => itemFromLine(line)),
      },
      context,
    ),
  );
}
