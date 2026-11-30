"use client";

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
import { ShoppingBagIcon } from "@heroicons/react/24/outline";
import { finishFor, formatPrice, frameFor, posterFor, posterRatio, priceFor, sizeFor } from "@/data/posters";
import { QuantityStepper } from "./QuantityStepper";
import { useShop } from "./ShopProvider";

export function BagSheet() {
  const { lines, itemCount, subtotal, isBagOpen, setBagOpen, setQuantity, removeFromBag } = useShop();
  const close = () => setBagOpen(false);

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

            <Divider />

            <VStack gap={1}>
              <HStack justify="between" vAlign="center">
                <Text weight="semibold">
                  Subtotal · {itemCount} {itemCount === 1 ? "print" : "prints"}
                </Text>
                <Text type="large" weight="bold" hasTabularNumbers>
                  {formatPrice(subtotal)}
                </Text>
              </HStack>
              <Text type="supporting" color="secondary">
                Shipping is added at checkout.
              </Text>
            </VStack>

            <Button label="Checkout" variant="primary" size="lg" width="100%" href="/checkout" onClick={close} />
          </>
        )}
      </VStack>
    </BottomSheet>
  );
}
