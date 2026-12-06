"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { HStack, Layout, LayoutContent, VStack } from "@astryxdesign/core/Layout";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Card } from "@astryxdesign/core/Card";
import { Link } from "@astryxdesign/core/Link";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { AspectRatio } from "@astryxdesign/core/AspectRatio";
import { Divider } from "@astryxdesign/core/Divider";
import { Collapsible, CollapsibleGroup } from "@astryxdesign/core/Collapsible";
import { MetadataList, MetadataListItem } from "@astryxdesign/core/MetadataList";
import { useMediaQuery } from "@astryxdesign/core/hooks";
import { ArrowLeftIcon } from "@heroicons/react/20/solid";
import { catalogShipping, deliveredPrice } from "@/data/checkout";
import { DELIVERY_MAX_DAYS, HANDLING_MAX_DAYS, TRANSIT_MAX_DAYS } from "@/data/policies";
import {
  DEFAULT_FINISH,
  DEFAULT_FRAME,
  DEFAULT_SIZE,
  POSTERS,
  finishFor,
  formatPrice,
  frameFor,
  posterFor,
  posterRatio,
  sizeFor,
  type FinishId,
  type FrameId,
  type Poster,
  type SizeId,
} from "@/data/posters";
import { trackSelectItem, trackViewItem } from "@/lib/analytics";
import { InTheBox } from "./InTheBox";
import { PdpStallOffer } from "./PdpStallOffer";
import { ProductGallery } from "./ProductGallery";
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
              <VisuallyHidden>{other.title}, view print</VisuallyHidden>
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
  const isMobile = useMediaQuery("(max-width: 767px)");
  const [sizeId, setSizeId] = useState<SizeId>(initialSizeId);
  const [finishId, setFinishId] = useState<FinishId>(initialFinishId);
  const [frameId, setFrameId] = useState<FrameId>(initialFrameId);
  const [quantity, setQuantity] = useState(1);
  const [optionChanges, setOptionChanges] = useState(0);
  const [stickyVisible, setStickyVisible] = useState(false);
  const [viewedAt, setViewedAt] = useState(0);
  const buyRef = useRef<HTMLDivElement>(null);
  const size = sizeFor(sizeId);
  const us = deliveredPrice(sizeId, finishId, frameId, quantity, "US");
  const caShip = catalogShipping(sizeId) * quantity;
  const variantLabel = `${size.label} · ${finishFor(finishId).label} · ${frameFor(frameId).label}`;

  useEffect(() => {
    setViewedAt(Date.now());
    trackViewItem({
      posterId: poster.id,
      sizeId: initialSizeId,
      finishId: initialFinishId,
      frameId: initialFrameId,
    });
  }, [poster.id, initialSizeId, initialFinishId, initialFrameId]);

  useEffect(() => {
    if (!isMobile || !buyRef.current) return;
    const node = buyRef.current;
    const observer = new IntersectionObserver(([entry]) => setStickyVisible(!entry.isIntersecting), {
      threshold: 0,
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [isMobile]);

  // Publish sticky-buy height so the session offer can stack above it on phone PDPs.
  useEffect(() => {
    const root = document.documentElement;
    if (!isMobile || !stickyVisible) {
      root.style.removeProperty("--sticky-buy-height");
      root.removeAttribute("data-pdp-sticky-buy");
      return;
    }
    const node = document.querySelector(`.${styles.stickyBuy}`) as HTMLElement | null;
    if (!node) return;
    const publish = () => {
      root.style.setProperty("--sticky-buy-height", `${node.offsetHeight}px`);
      root.setAttribute("data-pdp-sticky-buy", "1");
    };
    publish();
    const ro = new ResizeObserver(publish);
    ro.observe(node);
    return () => {
      ro.disconnect();
      root.style.removeProperty("--sticky-buy-height");
      root.removeAttribute("data-pdp-sticky-buy");
    };
  }, [isMobile, stickyVisible]);

  const bumpOptions = (next?: { sizeId?: SizeId; finishId?: FinishId; frameId?: FrameId }) => {
    setOptionChanges(count => count + 1);
    trackSelectItem({
      posterId: poster.id,
      sizeId: next?.sizeId ?? sizeId,
      finishId: next?.finishId ?? finishId,
      frameId: next?.frameId ?? frameId,
    });
  };

  const handleAdd = () => addToBag({ posterId: poster.id, sizeId, finishId, frameId, quantity });

  return (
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
                <ProductGallery poster={poster} />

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
                    <HStack gap={2} vAlign="end" wrap="wrap">
                      <Text type="large" weight="bold" hasTabularNumbers>
                        {formatPrice(us.total)}
                      </Text>
                      <Text color="secondary">
                        {variantLabel} · delivered in the US
                      </Text>
                    </HStack>
                    {us.shipping === 0 ? (
                      <Text type="supporting" color="secondary" textWrap="pretty">
                        Canada: {formatPrice(us.print)} + {formatPrice(caShip)} shipping ={" "}
                        {formatPrice(us.print + caShip)} at checkout.
                      </Text>
                    ) : (
                      <Text type="supporting" color="secondary" textWrap="pretty">
                        Print {formatPrice(us.print)} · shipping {formatPrice(us.shipping)} in the US · Canada adds the
                        same size-based rate at checkout.
                      </Text>
                    )}
                  </VStack>

                  <HStack gap={2} wrap="wrap">
                    <Button
                      label="Popular: A4 desk"
                      variant={sizeId === "a4" ? "primary" : "secondary"}
                      size="sm"
                      onClick={() => {
                        setSizeId("a4");
                        bumpOptions({ sizeId: "a4" });
                      }}
                    />
                    <Button
                      label="Popular: 13 × 19 wall"
                      variant={sizeId === "s13x19" ? "primary" : "secondary"}
                      size="sm"
                      onClick={() => {
                        setSizeId("s13x19");
                        bumpOptions({ sizeId: "s13x19" });
                      }}
                    />
                  </HStack>

                  <SizePicker
                    posterTitle={poster.title}
                    sizeId={sizeId}
                    onSizeChange={id => {
                      setSizeId(id);
                      bumpOptions({ sizeId: id });
                    }}
                    finishId={finishId}
                    onFinishChange={id => {
                      setFinishId(id);
                      bumpOptions({ finishId: id });
                    }}
                    frameId={frameId}
                    onFrameChange={id => {
                      setFrameId(id);
                      bumpOptions({ frameId: id });
                    }}
                    quantity={quantity}
                    onQuantityChange={setQuantity}
                  />

                  <PdpStallOffer
                    posterId={poster.id}
                    sizeId={sizeId}
                    finishId={finishId}
                    frameId={frameId}
                    optionChanges={optionChanges}
                    viewedAt={viewedAt}
                    onAddWithOffer={() => addToBag({ posterId: poster.id, sizeId, finishId, frameId, quantity: 1 })}
                  />

                  <VStack gap={2} ref={buyRef}>
                    <Button
                      label={`Add to bag · ${formatPrice(us.total)}`}
                      variant="primary"
                      size="lg"
                      width="100%"
                      onClick={handleAdd}
                    />
                    <Text type="supporting" color="secondary" textWrap="pretty">
                      {frameId === "framed"
                        ? "Printed to order on heavyweight matte stock, framed in black wood and shipped boxed."
                        : "Printed to order on heavyweight matte stock and shipped rolled."}
                    </Text>
                  </VStack>

                  <CollapsibleGroup type="multiple" defaultValue={isMobile ? ["about", "shipping"] : ["about"]}>
                    <Divider />
                    <Collapsible
                      value="about"
                      trigger={
                        <Heading level={3} accessibilityLevel={2}>
                          About this print
                        </Heading>
                      }>
                      <VStack gap={4}>
                        <Text textWrap="pretty">{poster.description}</Text>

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
                      defaultIsOpen={isMobile}
                      trigger={
                        <Heading level={3} accessibilityLevel={2}>
                          Print &amp; shipping
                        </Heading>
                      }>
                      <VStack gap={2}>
                        <Text textWrap="pretty">
                          Printed edge to edge on heavyweight matte stock. Unframed prints ship rolled in a tube;
                          framed prints come in a black wood frame and ship boxed. A4 and 13 × 19″ ship free in the
                          United States. Canada and larger sizes use the size-based rates shown at checkout (from{" "}
                          {formatPrice(catalogShipping("a4"))} up to {formatPrice(catalogShipping("s30x40"))}).
                        </Text>
                        <Text color="secondary">
                          Standard tracked shipping · United States and Canada only · delivered within{" "}
                          {DELIVERY_MAX_DAYS} days of ordering.
                        </Text>
                        <Text color="secondary" textWrap="pretty">
                          We’re a small operation making your piece by hand: allow up to {HANDLING_MAX_DAYS} days to
                          make it and up to {TRANSIT_MAX_DAYS} days in transit.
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

          {isMobile && stickyVisible ? (
            <HStack className={styles.stickyBuy} gap={3} vAlign="center" justify="between">
              <VStack gap={0.5} width="100%">
                <Text weight="semibold">{poster.title}</Text>
                <Text type="supporting" color="secondary">
                  {variantLabel} · {formatPrice(us.total)}
                  {us.shipping === 0
                    ? " delivered in the US"
                    : ` · print ${formatPrice(us.print)} · ship ${formatPrice(us.shipping)}`}
                </Text>
              </VStack>
              <Button label="Add to bag" variant="primary" size="md" onClick={handleAdd} />
            </HStack>
          ) : null}
        </LayoutContent>
      }
    />
  );
}
