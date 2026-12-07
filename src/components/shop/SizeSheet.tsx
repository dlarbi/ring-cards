"use client";

import { useState } from "react";
import Image from "next/image";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { BottomSheet } from "@astryxdesign/core/BottomSheet";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Icon } from "@astryxdesign/core/Icon";
import { ClickableCard } from "@astryxdesign/core/ClickableCard";
import { Divider } from "@astryxdesign/core/Divider";
import { AspectRatio } from "@astryxdesign/core/AspectRatio";
import { Lightbox } from "@astryxdesign/core/Lightbox";
import { ArrowRightIcon, ArrowsPointingOutIcon } from "@heroicons/react/20/solid";
import { isFreeUsShipping } from "@/data/checkout";
import {
  DEFAULT_FINISH,
  DEFAULT_FRAME,
  DEFAULT_SIZE,
  finishFor,
  formatPrice,
  frameFor,
  posterFor,
  posterRatio,
  priceFor,
  sizeFor,
  type FinishId,
  type FrameId,
  type Poster,
  type SizeId,
} from "@/data/posters";
import { SizePicker } from "./SizePicker";
import { useShop } from "./ShopProvider";
import { Thai } from "./Thai";
import { useAddToBag } from "./useAddToBag";
import styles from "./shop.module.css";

/** Quick add from the catalog: size and quantity without leaving the wall. */
export function SizeSheet() {
  const { activePosterId, closePoster } = useShop();
  const addToBag = useAddToBag();
  const [sizeId, setSizeId] = useState<SizeId>(DEFAULT_SIZE);
  const [finishId, setFinishId] = useState<FinishId>(DEFAULT_FINISH);
  const [frameId, setFrameId] = useState<FrameId>(DEFAULT_FRAME);
  const [quantity, setQuantity] = useState(1);
  const [isLightboxOpen, setLightboxOpen] = useState(false);
  const [openedFor, setOpenedFor] = useState<string | null>(null);
  // Keeps the last poster on screen while the sheet plays its exit motion.
  const [lastPoster, setLastPoster] = useState<Poster | undefined>(undefined);

  const activePoster = activePosterId ? posterFor(activePosterId) : undefined;
  if (activePosterId !== openedFor) {
    setOpenedFor(activePosterId);
    if (activePoster) {
      setLastPoster(activePoster);
      setSizeId(DEFAULT_SIZE);
      setFinishId(DEFAULT_FINISH);
      setFrameId(DEFAULT_FRAME);
      setQuantity(1);
    }
  }
  const poster = activePoster ?? lastPoster;

  if (!poster) return null;

  const handleAdd = () => {
    addToBag({ posterId: poster.id, sizeId, finishId, frameId, quantity });
    closePoster();
  };

  const printPrice = priceFor(sizeId, finishId, frameId) * quantity;
  const isFreeUsShip = isFreeUsShipping(sizeId, frameId);
  const shipNote = isFreeUsShip ? "free US shipping" : "plus shipping";

  return (
    <>
      <BottomSheet
        isOpen={Boolean(activePoster)}
        onOpenChange={isOpen => {
          if (!isOpen) closePoster();
        }}
        label={`Choose a size for ${poster.title}`}
        padding={5}>
        <VStack gap={5}>
          <HStack gap={4} vAlign="start">
            <VStack width={104}>
              <ClickableCard
                label={`View ${poster.title} full screen`}
                padding={0}
                variant="transparent"
                onClick={() => setLightboxOpen(true)}
                className={styles.productFrame}>
                <AspectRatio ratio={posterRatio(poster)} fit="cover">
                  <Image src={poster.image} alt="" fill sizes="104px" placeholder="blur" />
                </AspectRatio>
              </ClickableCard>
            </VStack>
            <VStack gap={1} width="100%">
              <HStack justify="between" vAlign="start" gap={2}>
                <Text type="supporting" weight="semibold" className={styles.kicker}>
                  <Thai>{poster.thai}</Thai>
                </Text>
                <IconButton label="Close" icon={<Icon icon="close" />} variant="ghost" size="sm" onClick={closePoster} />
              </HStack>
              <Heading level={2}>{poster.title}</Heading>
              <Text type="supporting" color="secondary">
                {poster.series} · {poster.place} · {poster.date}
              </Text>
              <HStack gap={2} wrap="wrap">
                <Button
                  label="Zoom"
                  variant="ghost"
                  size="sm"
                  icon={<Icon icon={ArrowsPointingOutIcon} />}
                  onClick={() => setLightboxOpen(true)}
                />
                <Button
                  label="Details"
                  variant="ghost"
                  size="sm"
                  icon={<Icon icon={ArrowRightIcon} />}
                  href={`/poster/${poster.id}`}
                  onClick={closePoster}
                />
              </HStack>
            </VStack>
          </HStack>

          <HStack gap={2} wrap="wrap">
            <Button
              label="Popular: A4 desk"
              variant={sizeId === "a4" ? "primary" : "secondary"}
              size="sm"
              onClick={() => setSizeId("a4")}
            />
            <Button
              label="Popular: 13 × 19 wall"
              variant={sizeId === "s13x19" ? "primary" : "secondary"}
              size="sm"
              onClick={() => setSizeId("s13x19")}
            />
          </HStack>

          <SizePicker
            posterTitle={poster.title}
            sizeId={sizeId}
            onSizeChange={setSizeId}
            finishId={finishId}
            onFinishChange={setFinishId}
            frameId={frameId}
            onFrameChange={setFrameId}
            quantity={quantity}
            onQuantityChange={setQuantity}
          />

          <Button
            label={`Add to bag · ${formatPrice(printPrice)}`}
            variant="primary"
            size="lg"
            width="100%"
            onClick={handleAdd}
          />

          <Divider />

          <Text type="supporting" color="secondary" textWrap="pretty">
            {sizeFor(sizeId).label} · {finishFor(finishId).label} · {frameFor(frameId).label} · {shipNote}.{" "}
            {frameId === "framed"
              ? "Printed to order on heavyweight matte stock, framed in black wood and shipped boxed."
              : "Printed to order on heavyweight matte stock and shipped rolled."}
          </Text>
        </VStack>
      </BottomSheet>

      {isLightboxOpen ? (
        <Lightbox
          isOpen={isLightboxOpen}
          onOpenChange={setLightboxOpen}
          hasZoom
          media={{
            src: poster.image.src,
            alt: poster.alt,
            caption: `${poster.title} · ${poster.place}, ${poster.date}`,
          }}
        />
      ) : null}
    </>
  );
}
