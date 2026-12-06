"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { BottomSheet } from "@astryxdesign/core/BottomSheet";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Icon } from "@astryxdesign/core/Icon";
import { Link } from "@astryxdesign/core/Link";
import { Divider } from "@astryxdesign/core/Divider";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { List, ListItem } from "@astryxdesign/core/List";
import { AspectRatio } from "@astryxdesign/core/AspectRatio";
import { Card } from "@astryxdesign/core/Card";
import { ShoppingBagIcon } from "@heroicons/react/24/outline";
import { deliveredPrice, priceOrder } from "@/data/checkout";
import { offerCopy } from "@/data/offers";
import { DELIVERY_MAX_DAYS } from "@/data/policies";
import { finishFor, formatPrice, frameFor, posterFor, posterRatio, priceFor, sizeFor } from "@/data/posters";
import { QuantityStepper } from "./QuantityStepper";
import { requestOfferQuote, returningBagEligible, saveActiveOfferClaim } from "./offersClient";
import { useShop } from "./ShopProvider";

export function BagSheet() {
  const { lines, itemCount, isBagOpen, setBagOpen, setQuantity, removeFromBag, offerClaim, setOfferClaim } = useShop();
  const [returningVisible, setReturningVisible] = useState(false);
  const [returningBusy, setReturningBusy] = useState(false);
  const close = () => setBagOpen(false);

  const totals = priceOrder(lines, "standard", { country: "US", offer: offerClaim });
  const showReturning =
    returningVisible &&
    returningBagEligible(lines) &&
    !(offerClaim?.campaignId === "pdp_stall") &&
    !(offerClaim?.campaignId === "returning_bag") &&
    !(offerClaim?.campaignId === "lander_collection");

  useEffect(() => {
    if (!isBagOpen) return;
    setReturningVisible(returningBagEligible(lines));
  }, [isBagOpen, lines]);

  const applyReturning = async () => {
    if (lines.length !== 1) return;
    setReturningBusy(true);
    try {
      const claim = await requestOfferQuote("returning_bag", lines[0]);
      if (!claim) return;
      saveActiveOfferClaim(claim);
      setOfferClaim(claim);
      setReturningVisible(false);
    } finally {
      setReturningBusy(false);
    }
  };

  return (
    <BottomSheet isOpen={isBagOpen} onOpenChange={setBagOpen} label="Your bag" padding={5}>
      <VStack gap={5}>
        <HStack justify="between" vAlign="center">
          <Heading level={2}>Your bag</Heading>
          <IconButton label="Close bag" icon={<Icon icon="close" />} variant="ghost" onClick={close} />
        </HStack>

        {lines.length === 0 ? (
          <EmptyState
            icon={<Icon icon={ShoppingBagIcon} size="lg" />}
            title="Your bag is empty"
            description="Pick a card, choose a size, and it lands here."
            actions={<Button label="Browse the cards" variant="primary" href="/#cards" onClick={close} />}
          />
        ) : (
          <>
            <List hasDividers edge="flush">
              {lines.map(line => {
                const poster = posterFor(line.posterId);
                if (!poster) return null;
                const size = sizeFor(line.sizeId);
                const unitPrice = priceFor(line.sizeId, line.finishId, line.frameId);
                const lineDelivered = deliveredPrice(line.sizeId, line.finishId, line.frameId, line.quantity, "US");
                const lineKey = {
                  posterId: line.posterId,
                  sizeId: line.sizeId,
                  finishId: line.finishId,
                  frameId: line.frameId,
                };
                const rowKey = `${line.posterId}-${line.sizeId}-${line.finishId}-${line.frameId}`;
                return (
                  <ListItem
                    key={rowKey}
                    itemKey={rowKey}
                    align="start"
                    startContent={
                      <VStack width={56}>
                        <AspectRatio ratio={posterRatio(poster)} fit="cover">
                          <Image src={poster.image} alt="" fill sizes="56px" />
                        </AspectRatio>
                      </VStack>
                    }
                    label={
                      <Link href={`/poster/${poster.id}`} type="inherit" onClick={close}>
                        {poster.title}
                      </Link>
                    }
                    description={
                      <VStack gap={2}>
                        <Text type="supporting" color="secondary">
                          {size.label} · {finishFor(line.finishId).label} · {frameFor(line.frameId).label} ·{" "}
                          {formatPrice(unitPrice)} each
                        </Text>
                        <Text type="supporting" color="secondary">
                          {lineDelivered.shipping === 0
                            ? `${formatPrice(lineDelivered.total)} delivered in the US`
                            : `Print ${formatPrice(lineDelivered.print)} · ship ${formatPrice(lineDelivered.shipping)}`}
                        </Text>
                        <HStack gap={2} vAlign="center" wrap="wrap">
                          <QuantityStepper
                            size="sm"
                            value={line.quantity}
                            onChange={quantity => setQuantity(lineKey, quantity)}
                            label={`Quantity of ${poster.title}, ${size.label}`}
                          />
                          <Button
                            label="Remove"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeFromBag(lineKey)}
                          />
                        </HStack>
                      </VStack>
                    }
                    endContent={
                      <Text weight="semibold" hasTabularNumbers>
                        {formatPrice(unitPrice * line.quantity)}
                      </Text>
                    }
                  />
                );
              })}
            </List>

            {showReturning ? (
              <Card padding={4}>
                <VStack gap={3}>
                  <Text weight="semibold" textWrap="pretty">
                    {offerCopy("returning_bag", "s13x19").headline}
                  </Text>
                  <Text type="supporting" color="secondary" textWrap="pretty">
                    {offerCopy("returning_bag", "s13x19").detail}
                  </Text>
                  <Button
                    label={returningBusy ? "Applying…" : offerCopy("returning_bag", "s13x19").cta}
                    variant="primary"
                    size="md"
                    isDisabled={returningBusy}
                    onClick={() => void applyReturning()}
                  />
                </VStack>
              </Card>
            ) : null}

            <Divider />

            <VStack gap={1}>
              <HStack justify="between" vAlign="center">
                <Text weight="semibold">
                  Subtotal · {itemCount} {itemCount === 1 ? "print" : "prints"}
                </Text>
                <Text type="large" weight="bold" hasTabularNumbers>
                  {formatPrice(totals.subtotal)}
                </Text>
              </HStack>
              {totals.discount > 0 ? (
                <HStack justify="between" vAlign="center">
                  <Text type="supporting" color="secondary">
                    Offer
                  </Text>
                  <Text type="supporting" color="secondary" hasTabularNumbers>
                    −{formatPrice(totals.discount)}
                  </Text>
                </HStack>
              ) : null}
              <HStack justify="between" vAlign="center">
                <Text type="supporting" color="secondary">
                  Shipping (US estimate)
                </Text>
                <Text type="supporting" color="secondary" hasTabularNumbers>
                  {formatPrice(totals.shipping)}
                </Text>
              </HStack>
              <HStack justify="between" vAlign="center">
                <Text weight="semibold">Estimated total (US)</Text>
                <Text type="large" weight="bold" hasTabularNumbers>
                  {formatPrice(totals.total)}
                </Text>
              </HStack>
              <Text type="supporting" color="secondary">
                Orders arrive within {DELIVERY_MAX_DAYS} days of ordering. Canada and final shipping are confirmed at
                checkout.
              </Text>
            </VStack>

            <Button label="Checkout" variant="primary" size="lg" width="100%" href="/checkout" onClick={close} />
          </>
        )}
      </VStack>
    </BottomSheet>
  );
}
