"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { AspectRatio } from "@astryxdesign/core/AspectRatio";
import { List, ListItem } from "@astryxdesign/core/List";
import type { LanderConfig } from "@/data/landers";
import { formatPrice, framedAlt, posterFor, posterRatio, type Poster } from "@/data/posters";
import {
  trackAddToCart,
  trackAddToCartLines,
  trackOfferView,
  trackSelectItem,
} from "@/lib/analytics";
import { requestCollectionLanderQuote, saveActiveOfferClaim } from "./offersClient";
import { useShop } from "./ShopProvider";
import { Thai } from "./Thai";
import styles from "./shop.module.css";

function rememberOfferId(offerId: string) {
  try {
    window.sessionStorage.setItem("ring-cards.active-offer-id", offerId);
  } catch {
    // ignore
  }
}

function CoverThumb({
  poster,
  framed,
  selected,
  onSelect,
}: {
  poster: Poster;
  framed: boolean;
  selected: boolean;
  onSelect: () => void;
}) {
  const image = framed ? poster.framedImage : poster.image;
  const alt = framed ? framedAlt(poster) : poster.alt;
  return (
    <button type="button" className={styles.offerThumbButton} aria-pressed={selected} onClick={onSelect}>
      <Card padding={0} className={`${styles.coverFrame} ${selected ? styles.offerCoverSelected : ""}`}>
        <AspectRatio ratio={posterRatio(poster)} fit="cover">
          <Image src={image} alt={alt} fill placeholder="blur" sizes="120px" />
        </AspectRatio>
        <VStack gap={0.5} paddingInline={2} paddingBlock={2}>
          <Text weight="bold" type="supporting">
            {poster.title}
          </Text>
        </VStack>
      </Card>
    </button>
  );
}

export function OfferLander({ lander }: { lander: LanderConfig }) {
  const router = useRouter();
  const { addToBag, replaceBag, setOfferClaim, setBagOpen } = useShop();
  const [posterId, setPosterId] = useState(lander.defaultPosterId);
  const [busy, setBusy] = useState(false);
  const posters = lander.posterIds.map(id => posterFor(id)).filter((p): p is Poster => Boolean(p));
  const active = posterFor(posterId) ?? posters[0];
  const showFramed = lander.frameId === "framed";
  const heroImage = showFramed ? active.framedImage : active.image;
  const heroAlt = showFramed ? framedAlt(active) : active.alt;
  const analyticsCtx = { trafficType: "commercial" as const, offerId: lander.offerId };

  useEffect(() => {
    rememberOfferId(lander.offerId);
    const items =
      lander.kind === "collection"
        ? lander.posterIds.map(id => ({
            posterId: id,
            sizeId: lander.sizeId,
            finishId: lander.finishId,
            frameId: lander.frameId,
            quantity: 1,
          }))
        : [
            {
              posterId: lander.defaultPosterId,
              sizeId: lander.sizeId,
              finishId: lander.finishId,
              frameId: lander.frameId,
              quantity: 1,
            },
          ];
    trackOfferView({
      offerId: lander.offerId,
      slug: lander.slug,
      value: lander.targetPrice,
      items,
    });
  }, [lander]);

  const selectPoster = (id: string) => {
    if (id === posterId) return;
    setPosterId(id);
    trackSelectItem(
      {
        posterId: id,
        sizeId: lander.sizeId,
        finishId: lander.finishId,
        frameId: lander.frameId,
      },
      { ...analyticsCtx, listId: lander.offerId, listName: lander.headline },
    );
  };

  const handleSingleAdd = () => {
    const line = {
      posterId,
      sizeId: lander.sizeId,
      finishId: lander.finishId,
      frameId: lander.frameId,
      quantity: 1,
    };
    addToBag(line);
    trackAddToCart(line, analyticsCtx);
    setBagOpen(true);
  };

  const handleCollectionAdd = async () => {
    setBusy(true);
    try {
      const claim = await requestCollectionLanderQuote(lander.slug);
      if (!claim) return;
      const lines = lander.posterIds.map(id => ({
        posterId: id,
        sizeId: lander.sizeId,
        finishId: lander.finishId,
        frameId: lander.frameId,
        quantity: 1,
      }));
      replaceBag(lines);
      saveActiveOfferClaim(claim);
      setOfferClaim(claim);
      trackAddToCartLines(lines, lander.targetPrice, analyticsCtx);
      router.push("/checkout");
    } finally {
      setBusy(false);
    }
  };

  return (
    <HStack as="main" justify="center" className={styles.offerLander}>
      <VStack width="100%" maxWidth={1100} paddingInline={4} paddingBlockStart={6} paddingBlockEnd={10} gap={8}>
        <Grid columns={{ minWidth: 300, max: 2 }} columnGap={10} rowGap={8} align="start">
          <VStack className={styles.offerStage} gap={4}>
            <VStack className={styles.offerHeroFrame}>
              <AspectRatio ratio={posterRatio(active)} fit="cover">
                <Image
                  src={heroImage}
                  alt={heroAlt}
                  fill
                  priority
                  placeholder="blur"
                  sizes="(min-width: 900px) min(48vw, 540px), 92vw"
                  className={styles.offerHeroImage}
                />
              </AspectRatio>
            </VStack>
            {lander.kind === "collection" ? (
              <Grid columns={3} gap={3}>
                {posters.map(poster => (
                  <AspectRatio key={poster.id} ratio={posterRatio(poster)} fit="cover">
                    <Image src={poster.image} alt={poster.alt} fill placeholder="blur" sizes="30vw" />
                  </AspectRatio>
                ))}
              </Grid>
            ) : (
              <Grid columns={{ minWidth: 100, max: 5 }} gap={3}>
                {posters.map(poster => (
                  <CoverThumb
                    key={poster.id}
                    poster={poster}
                    framed={showFramed}
                    selected={poster.id === active.id}
                    onSelect={() => selectPoster(poster.id)}
                  />
                ))}
              </Grid>
            )}
          </VStack>

          <VStack gap={5} className={styles.offerCopy}>
            <Text as="div" type="label" weight="semibold" className={`${styles.kicker} ${styles.fadeUp}`}>
              <Thai>ข้อเสนอ</Thai> ·{" "}
              <Text as="span" type="inherit" className={styles.tracked}>
                {lander.kicker}
              </Text>
            </Text>

            <Text as="p" type="inherit" display="block" className={styles.wordmark}>
              <Text as="span" type="inherit" className={styles.wordLine}>
                Ring
              </Text>
              <Text as="span" type="inherit" className={`${styles.wordLine} ${styles.wordAccent}`}>
                Cards
              </Text>
            </Text>

            <VStack gap={3} className={styles.fadeUp}>
              <Heading level={1} textWrap="balance">
                {lander.headline}
              </Heading>
              <Text type="large" textWrap="pretty">
                {lander.subhead}
              </Text>
              <HStack gap={2} vAlign="end" wrap="wrap">
                <Text type="display-2" weight="bold" hasTabularNumbers>
                  {formatPrice(lander.targetPrice)}
                </Text>
                {lander.listPrice > lander.targetPrice ? (
                  <Text color="secondary" hasTabularNumbers>
                    list {formatPrice(lander.listPrice)}
                  </Text>
                ) : null}
              </HStack>
              <Text type="supporting" color="secondary">
                {lander.shippingBlurb}
              </Text>
              <Button
                label={busy ? "Adding…" : lander.cta}
                variant="primary"
                size="lg"
                isDisabled={busy}
                onClick={lander.kind === "collection" ? handleCollectionAdd : handleSingleAdd}
              />
              {lander.kind === "single" ? (
                <Text type="supporting" color="secondary">
                  {active.title} · {active.place} · {active.date}
                </Text>
              ) : (
                <Text type="supporting" color="secondary">
                  One tap adds all three covers and opens checkout.
                </Text>
              )}
            </VStack>

            <List hasDividers edge="flush">
              {lander.includes.map(item => (
                <ListItem key={item} itemKey={item} label={item} />
              ))}
            </List>
          </VStack>
        </Grid>
      </VStack>
    </HStack>
  );
}
