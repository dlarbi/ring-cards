"use client";

import { useEffect, useRef, useState } from "react";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { offerCopy, type OfferClaim } from "@/data/offers";
import type { FinishId, FrameId, SizeId } from "@/data/posters";
import { canShowPdpOffer, dismissPdpOffer, requestOfferQuote, saveActiveOfferClaim } from "./offersClient";
import { useShop } from "./ShopProvider";

type PdpStallOfferProps = {
  posterId: string;
  sizeId: SizeId;
  finishId: FinishId;
  frameId: FrameId;
  optionChanges: number;
  viewedAt: number;
  onAddWithOffer: (claim: OfferClaim) => void;
};

/** In-page $2 stall card between the size picker and Add to bag. Live for everyone (no holdout). */
export function PdpStallOffer({
  posterId,
  sizeId,
  finishId,
  frameId,
  optionChanges,
  viewedAt,
  onAddWithOffer,
}: PdpStallOfferProps) {
  const { lines, setOfferClaim } = useShop();
  const [isVisible, setVisible] = useState(false);
  const [isBusy, setBusy] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const eligibleVariant =
    finishId === "classic" && frameId === "unframed" && (sizeId === "a4" || sizeId === "s13x19");
  const alreadyInBag = lines.some(line => line.posterId === posterId);
  const copy = offerCopy("pdp_stall", sizeId);

  useEffect(() => {
    if (!eligibleVariant || alreadyInBag || !canShowPdpOffer(posterId)) {
      setVisible(false);
      return;
    }
    const readyByChange = optionChanges >= 1;
    if (readyByChange) {
      setVisible(true);
      return;
    }
    if (!viewedAt) return;
    const remaining = Math.max(0, 45_000 - (Date.now() - viewedAt));
    const timer = window.setTimeout(() => setVisible(true), remaining);
    return () => window.clearTimeout(timer);
  }, [eligibleVariant, alreadyInBag, optionChanges, posterId, viewedAt, sizeId, finishId, frameId]);

  useEffect(() => {
    if (!isVisible) return;
    cardRef.current?.focus();
  }, [isVisible]);

  if (!isVisible || !eligibleVariant) return null;

  const handleDismiss = () => {
    dismissPdpOffer(posterId);
    setVisible(false);
  };

  const handleAdd = async () => {
    setBusy(true);
    try {
      const claim = await requestOfferQuote("pdp_stall", {
        posterId,
        sizeId,
        finishId,
        frameId,
        quantity: 1,
      });
      if (!claim) return;
      saveActiveOfferClaim(claim);
      setOfferClaim(claim);
      onAddWithOffer(claim);
      setVisible(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div ref={cardRef} tabIndex={-1} aria-live="polite">
      <Card padding={4}>
        <VStack gap={3}>
          <Text weight="semibold" textWrap="pretty">
            {copy.headline}
          </Text>
          <Text type="supporting" color="secondary" textWrap="pretty">
            {copy.detail}
          </Text>
          <HStack gap={2} wrap="wrap">
            <Button
              label={isBusy ? "Adding…" : copy.cta}
              variant="primary"
              size="md"
              isDisabled={isBusy}
              onClick={() => void handleAdd()}
            />
            <Button label="Not now" variant="ghost" size="md" onClick={handleDismiss} />
          </HStack>
        </VStack>
      </Card>
    </div>
  );
}
