"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { HStack, Layout, LayoutContent, VStack } from "@astryxdesign/core/Layout";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Card } from "@astryxdesign/core/Card";
import { ClickableCard } from "@astryxdesign/core/ClickableCard";
import { Link } from "@astryxdesign/core/Link";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { AspectRatio } from "@astryxdesign/core/AspectRatio";
import { Divider } from "@astryxdesign/core/Divider";
import { Collapsible, CollapsibleGroup } from "@astryxdesign/core/Collapsible";
import { MetadataList, MetadataListItem } from "@astryxdesign/core/MetadataList";
import { Lightbox } from "@astryxdesign/core/Lightbox";
import { ArrowLeftIcon, ArrowsPointingOutIcon } from "@heroicons/react/20/solid";
import { SHIPPING_BY_SIZE } from "@/data/checkout";
import { DELIVERY_MAX_DAYS, HANDLING_MAX_DAYS, TRANSIT_MAX_DAYS } from "@/data/policies";
import {
  DEFAULT_FINISH,
  DEFAULT_FRAME,
  DEFAULT_SIZE,
  POSTERS,
  finishFor,
  formatPrice,
  frameFor,
  framedAlt,
  posterFor,
  posterRatio,
  priceFor,
  sizeFor,
  type FinishId,
  type FrameId,
  type Poster,
  type SizeId,
} from "@/data/posters";
import { trackViewItem } from "@/lib/analytics";
import { InTheBox } from "./InTheBox";
import { SizePicker } from "./SizePicker";
import { Thai } from "./Thai";
import { useAddToBag } from "./useAddToBag";
import styles from "./shop.module.css";

const MORE_COUNT = Math.min(4, POSTERS.length - 1);

/** The next few covers on the wall, wrapping around and skipping this one, so every page links onward. */
function nextCovers(current: Poster): Poster[] {
  const start = POSTERS.indexOf(current);
  return Array.from({ length: MORE_COUNT }, (_, offset) => POSTERS[(start + offset + 1) % POSTERS.length]);
}

function MoreCovers({ poster }: { poster: Poster }) {
  return (
    <VStack as="section" gap={4} aria-labelledby="more-title">
      <Heading level={2} id="more-title">
        More covers
      </Heading>
      <Grid columns={{ minWidth: 140, max: MORE_COUNT }} gap={4} align="start">
        {nextCovers(poster).map(other => (
          <Card key={other.id} padding={0} className={styles.coverFrame}>
            <AspectRatio ratio={posterRatio(other)} fit="cover">
              <Image src={other.image} alt={other.alt} fill placeholder="blur" sizes="(min-width: 900px) 260px, 45vw" />
            </AspectRatio>
            <VStack gap={0.5} paddingInline={3} paddingBlock={2}>
              <Text weight="bold">{other.title}</Text>
              <Text type="supporting" color="secondary">
                {other.place} · {other.date}
              </Text>
            </VStack>
            <Link href={`/poster/${other.id}`} color="inherit" display="block" className={styles.stretchedLink}>
              <VisuallyHidden>{other.title} — view print</VisuallyHidden>
            </Link>
          </Card>
        ))}
      </Grid>
    </VStack>
  );
}

type ProductViewProps = {
  posterId: string;
  /** Options to open with, for landing pages that advertise one variant. Defaults to the shop's usual starting options. */
  initialSizeId?: SizeId;
  initialFinishId?: FinishId;
  initialFrameId?: FrameId;
};

export function ProductView({
  posterId,
  initialSizeId = DEFAULT_SIZE,
  initialFinishId = DEFAULT_FINISH,
  initialFrameId = DEFAULT_FRAME,
}: ProductViewProps) {
  const poster = posterFor(posterId) ?? POSTERS[0];
  const addToBag = useAddToBag();
  const [sizeId, setSizeId] = useState<SizeId>(initialSizeId);
  const [finishId, setFinishId] = useState<FinishId>(initialFinishId);
  const [frameId, setFrameId] = useState<FrameId>(initialFrameId);
  const [quantity, setQuantity] = useState(1);
  const [isLightboxOpen, setLightboxOpen] = useState(false);
  const [zoomKey, setZoomKey] = useState<"cover" | "framed">(initialFrameId === "framed" ? "framed" : "cover");
  const coverShot = { key: "cover" as const, image: poster.image, alt: poster.alt, note: undefined };
  const framedShot = {
    key: "framed" as const,
    image: poster.framedImage,
    alt: framedAlt(poster),
    note: "Shown in a black wood frame.",
  };
  const shots = initialFrameId === "framed" ? [framedShot, coverShot] : [coverShot, framedShot];
  const zoomed = shots.find(shot => shot.key === zoomKey) ?? shots[0];
  const size = sizeFor(sizeId);
  const unitPrice = priceFor(sizeId, finishId, frameId);

  useEffect(() => {
    trackViewItem({
      posterId: poster.id,
      sizeId: initialSizeId,
      finishId: initialFinishId,
      frameId: initialFrameId,
    });
  }, [poster.id, initialSizeId, initialFinishId, initialFrameId]);

  return (
    <>
      <Layout
        height="auto"
        contentWidth={1200}
        content={
          <LayoutContent role="main" padding={4}>
            <VStack gap={10} paddingBlockEnd={6}>
              <VStack gap={5}>
                <HStack>
                  <Button label="All cards" variant="ghost" size="sm" icon={<Icon icon={ArrowLeftIcon} />} href="/#cards" />
                </HStack>
                <Grid columns={{ minWidth: 320, max: 2, repeat: "fit" }} columnGap={10} rowGap={6}>
                  <VStack gap={3}>
                    {shots.map((shot, index) => (
                      <VStack key={shot.key} gap={2}>
                        <ClickableCard
                          label={
                            shot.key === "framed"
                              ? `Zoom into ${poster.title} in a black wood frame`
                              : `Zoom into ${poster.title}`
                          }
                          padding={0}
                          onClick={() => {
                            setZoomKey(shot.key);
                            setLightboxOpen(true);
                          }}
                          className={styles.productFrame}>
                          <Image
                            src={shot.image}
                            alt={shot.alt}
                            placeholder="blur"
                            quality={90}
                            loading={index === 0 ? "eager" : "lazy"}
                            fetchPriority={index === 0 ? "high" : "low"}
                            sizes="(min-width: 1080px) 560px, (min-width: 700px) 50vw, 100vw"
                            className={styles.productImage}
                          />
                        </ClickableCard>
                        {shot.note ? (
                          <Text type="supporting" color="secondary">
                            {shot.note}
                          </Text>
                        ) : null}
                      </VStack>
                    ))}
                    <HStack justify="center">
                      <Button
                        label="Tap to zoom"
                        variant="ghost"
                        size="sm"
                        icon={<Icon icon={ArrowsPointingOutIcon} />}
                        onClick={() => {
                          setZoomKey(shots[0].key);
                          setLightboxOpen(true);
                        }}
                      />
                    </HStack>
                  </VStack>

                  <VStack gap={6} className={styles.stickyInfo}>
                    <VStack gap={2}>
                      <Text type="label" weight="semibold" className={styles.kicker}>
                        {poster.number} · <Thai>{poster.thai}</Thai>
                      </Text>
                      <Heading level={1} type="display-2" textWrap="balance">
                        {poster.title}
                      </Heading>
                      <Text color="secondary">
                        {poster.series} · {poster.place} · {poster.date}
                      </Text>
                      <HStack gap={2} vAlign="end">
                        <Text type="large" weight="bold" hasTabularNumbers>
                          {formatPrice(unitPrice)}
                        </Text>
                        <Text color="secondary">
                          {size.label} · {finishFor(finishId).label} · {frameFor(frameId).label}
                        </Text>
                      </HStack>
                    </VStack>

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

                    <VStack gap={2}>
                      <Button
                        label={`Add to bag — ${formatPrice(unitPrice * quantity)}`}
                        variant="primary"
                        size="lg"
                        width="100%"
                        onClick={() => addToBag({ posterId: poster.id, sizeId, finishId, frameId, quantity })}
                      />
                      <Text type="supporting" color="secondary" textWrap="pretty">
                        {frameId === "framed"
                          ? "Printed to order on heavyweight matte stock, framed in black wood and shipped boxed."
                          : "Printed to order on heavyweight matte stock and shipped rolled."}
                      </Text>
                    </VStack>

                    <CollapsibleGroup type="multiple" defaultValue={["about"]}>
                      <Divider />
                      <Collapsible
                        value="about"
                        trigger={
                          <Heading level={3} accessibilityLevel={2}>
                            About this print
                          </Heading>
                        }>
                        <VStack gap={4}>
                          <Text textWrap="pretty">{poster.blurb}</Text>

                          <MetadataList>
                            <MetadataListItem label="Series">{poster.series}</MetadataListItem>
                            <MetadataListItem label="Place">{poster.place}</MetadataListItem>
                            <MetadataListItem label="Date">{poster.date}</MetadataListItem>
                          </MetadataList>
                        </VStack>
                      </Collapsible>
                      <Divider />
                      <Collapsible
                        value="shipping"
                        defaultIsOpen={false}
                        trigger={
                          <Heading level={3} accessibilityLevel={2}>
                            Print &amp; shipping
                          </Heading>
                        }>
                        <VStack gap={2}>
                          <Text textWrap="pretty">
                            Printed edge to edge on heavyweight matte stock. Unframed prints ship rolled in a tube;
                            framed prints come in a black wood frame and ship boxed. Shipping is sized to the print
                            (from {formatPrice(SHIPPING_BY_SIZE.a4)} for A4 up to{" "}
                            {formatPrice(SHIPPING_BY_SIZE.s30x40)} for 30 × 40″) — same rate framed or unframed.
                          </Text>
                          <Text color="secondary">
                            Standard tracked shipping · United States and Canada only · delivered within{" "}
                            {DELIVERY_MAX_DAYS} days of ordering · rate shown at checkout.
                          </Text>
                          <Text color="secondary" textWrap="pretty">
                            We’re a small operation making your piece by hand: allow up to {HANDLING_MAX_DAYS} days
                            to make it and up to {TRANSIT_MAX_DAYS} days in transit.
                          </Text>
                        </VStack>
                      </Collapsible>
                      <Divider />
                    </CollapsibleGroup>
                  </VStack>
                </Grid>
              </VStack>

              <InTheBox variant="packaging" />

              <MoreCovers poster={poster} />
            </VStack>
          </LayoutContent>
        }
      />

      <Lightbox
        isOpen={isLightboxOpen}
        onOpenChange={setLightboxOpen}
        hasZoom
        media={{
          src: zoomed.image.src,
          alt: zoomed.alt,
          caption:
            zoomed.key === "framed"
              ? `${poster.title} in a black wood frame`
              : `${poster.title} — ${poster.place}, ${poster.date}`,
        }}
      />
    </>
  );
}
