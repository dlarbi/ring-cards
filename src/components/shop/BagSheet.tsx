"use client";

import { useState } from "react";
import Image from "next/image";
import { HStack, Layout, LayoutContent, LayoutFooter, VStack } from "@astryxdesign/core/Layout";
import { BottomSheet } from "@astryxdesign/core/BottomSheet";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Icon } from "@astryxdesign/core/Icon";
import { Divider } from "@astryxdesign/core/Divider";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { List, ListItem } from "@astryxdesign/core/List";
import { AspectRatio } from "@astryxdesign/core/AspectRatio";
import { ShoppingBagIcon } from "@heroicons/react/24/outline";
import { POSTER_RATIO, formatPrice, posterFor, sizeFor } from "@/data/posters";
import { QuantityStepper } from "./QuantityStepper";
import { useShop } from "./ShopProvider";

export function BagSheet() {
  const { lines, itemCount, subtotal, isBagOpen, setBagOpen, setQuantity, removeFromBag } = useShop();
  const [isCheckoutOpen, setCheckoutOpen] = useState(false);

  return (
    <>
      <BottomSheet isOpen={isBagOpen} onOpenChange={setBagOpen} label="Your bag" padding={5}>
        <VStack gap={5}>
          <HStack justify="between" vAlign="center">
            <Heading level={2}>Your bag</Heading>
            <IconButton label="Close bag" icon={<Icon icon="close" />} variant="ghost" onClick={() => setBagOpen(false)} />
          </HStack>

          {lines.length === 0 ? (
            <EmptyState
              icon={<Icon icon={ShoppingBagIcon} size="lg" />}
              title="Your bag is empty"
              description="Pick a card, choose a size, and it lands here."
              actions={
                <Button label="Browse the cards" variant="primary" href="#cards" onClick={() => setBagOpen(false)} />
              }
            />
          ) : (
            <>
              <List hasDividers edge="flush">
                {lines.map(line => {
                  const poster = posterFor(line.posterId);
                  if (!poster) return null;
                  const size = sizeFor(line.sizeId);
                  return (
                    <ListItem
                      key={`${line.posterId}-${line.sizeId}`}
                      itemKey={`${line.posterId}-${line.sizeId}`}
                      align="start"
                      startContent={
                        <VStack width={56}>
                          <AspectRatio ratio={POSTER_RATIO} fit="cover">
                            <Image src={poster.image} alt="" fill sizes="56px" />
                          </AspectRatio>
                        </VStack>
                      }
                      label={poster.title}
                      description={
                        <VStack gap={2}>
                          <Text type="supporting" color="secondary">
                            {size.label} · {size.metric} · {formatPrice(size.price)} each
                          </Text>
                          <HStack gap={2} vAlign="center" wrap="wrap">
                            <QuantityStepper
                              size="sm"
                              value={line.quantity}
                              onChange={quantity => setQuantity(line.posterId, line.sizeId, quantity)}
                              label={`Quantity of ${poster.title}, ${size.label}`}
                            />
                            <Button
                              label="Remove"
                              variant="ghost"
                              size="sm"
                              onClick={() => removeFromBag(line.posterId, line.sizeId)}
                            />
                          </HStack>
                        </VStack>
                      }
                      endContent={
                        <Text weight="semibold" hasTabularNumbers>
                          {formatPrice(size.price * line.quantity)}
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
                  Shipping and taxes are worked out at checkout.
                </Text>
              </VStack>

              <Button label="Checkout" variant="primary" size="lg" width="100%" onClick={() => setCheckoutOpen(true)} />
            </>
          )}
        </VStack>
      </BottomSheet>

      <Dialog isOpen={isCheckoutOpen} onOpenChange={setCheckoutOpen} width={420}>
        <Layout
          height="auto"
          header={<DialogHeader title="Checkout opens soon" onOpenChange={setCheckoutOpen} />}
          content={
            <LayoutContent>
              <Text textWrap="pretty">
                This storefront is a preview, so it doesn&apos;t take payment yet. Your bag — {itemCount}{" "}
                {itemCount === 1 ? "print" : "prints"}, {formatPrice(subtotal)} — stays saved on this device.
              </Text>
            </LayoutContent>
          }
          footer={
            <LayoutFooter>
              <HStack justify="end" width="100%">
                <Button
                  label="Keep browsing"
                  variant="primary"
                  onClick={() => {
                    setCheckoutOpen(false);
                    setBagOpen(false);
                  }}
                />
              </HStack>
            </LayoutFooter>
          }
        />
      </Dialog>
    </>
  );
}
