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
import { Link } from "@astryxdesign/core/Link";
import { ClickableCard } from "@astryxdesign/core/ClickableCard";
import { Divider } from "@astryxdesign/core/Divider";
import { AspectRatio } from "@astryxdesign/core/AspectRatio";
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import { Lightbox } from "@astryxdesign/core/Lightbox";
import { useToast } from "@astryxdesign/core/Toast";
import { ArrowsPointingOutIcon } from "@heroicons/react/20/solid";
import {
  DEFAULT_SIZE,
  POSTER_RATIO,
  SIZES,
  formatPrice,
  posterFor,
  priceFor,
  sizeFor,
  type Poster,
  type SizeId,
} from "@/data/posters";
import { QuantityStepper } from "./QuantityStepper";
import { useShop } from "./ShopProvider";
import { Thai } from "./Thai";
import styles from "./shop.module.css";

export function SizeSheet() {
  const { activePosterId, closePoster, addToBag, setBagOpen } = useShop();
  const showToast = useToast();
  const [sizeId, setSizeId] = useState<SizeId>(DEFAULT_SIZE);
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
      setQuantity(1);
    }
  }
  const poster = activePoster ?? lastPoster;

  if (!poster) return null;

  const size = sizeFor(sizeId);
  const total = priceFor(sizeId) * quantity;

  const handleAdd = () => {
    addToBag({ posterId: poster.id, sizeId, quantity });
    closePoster();
    const dismiss = showToast({
      body: `${poster.title} · ${size.label}${quantity > 1 ? ` × ${quantity}` : ""} is in your bag`,
      uniqueID: "bag-add",
      endContent: (
        <Button
          label="View bag"
          variant="ghost"
          size="sm"
          onClick={() => {
            dismiss();
            setBagOpen(true);
          }}
        />
      ),
    });
  };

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
              <ClickableCard label={`View ${poster.title} full screen`} padding={0} onClick={() => setLightboxOpen(true)}>
                <AspectRatio ratio={POSTER_RATIO} fit="cover">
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
                {poster.series} · {poster.place} · {poster.year}
              </Text>
              <HStack>
                <Button
                  label="View full poster"
                  variant="ghost"
                  size="sm"
                  icon={<Icon icon={ArrowsPointingOutIcon} />}
                  onClick={() => setLightboxOpen(true)}
                />
              </HStack>
            </VStack>
          </HStack>

          <RadioList label="Size" value={sizeId} onChange={value => setSizeId(value as SizeId)}>
            {SIZES.map(option => (
              <RadioListItem
                key={option.id}
                value={option.id}
                label={option.label}
                description={`${option.metric} · ${option.imperial}`}
                endContent={
                  <Text weight="semibold" hasTabularNumbers>
                    {formatPrice(option.price)}
                  </Text>
                }
              />
            ))}
          </RadioList>

          <HStack justify="between" vAlign="center">
            <Text weight="semibold">Quantity</Text>
            <QuantityStepper value={quantity} onChange={setQuantity} label={`Quantity of ${poster.title}`} />
          </HStack>

          <Button
            label={`Add to bag — ${formatPrice(total)}`}
            variant="primary"
            size="lg"
            width="100%"
            onClick={handleAdd}
          />

          <Divider />

          <VStack gap={2}>
            <Text color="secondary" textWrap="pretty">
              {poster.blurb}
            </Text>
            <Text type="supporting" color="secondary" textWrap="pretty">
              Printed to order on heavyweight matte stock and shipped rolled. Source photo:{" "}
              <Link href={poster.credit.href} isExternalLink type="inherit">
                {poster.credit.author}
              </Link>{" "}
              · {poster.credit.license}.
            </Text>
          </VStack>
        </VStack>
      </BottomSheet>

      <Lightbox
        isOpen={isLightboxOpen}
        onOpenChange={setLightboxOpen}
        hasZoom
        media={{
          src: poster.image.src,
          alt: poster.alt,
          caption: `${poster.title} — ${poster.place}, ${poster.year}`,
        }}
      />
    </>
  );
}
