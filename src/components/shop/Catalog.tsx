"use client";

import Image from "next/image";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { ClickableCard } from "@astryxdesign/core/ClickableCard";
import { AspectRatio } from "@astryxdesign/core/AspectRatio";
import { POSTER_RATIO, POSTERS, SIZES, formatPrice, type Poster } from "@/data/posters";
import { useShop } from "./ShopProvider";
import { Thai } from "./Thai";
import styles from "./shop.module.css";

const FROM_PRICE = Math.min(...SIZES.map(size => size.price));

function PosterTile({ poster }: { poster: Poster }) {
  const { openPoster } = useShop();
  const titleId = `${poster.id}-title`;

  return (
    <VStack as="article" gap={3} justify="between" height="100%" aria-labelledby={titleId} className={styles.tile}>
      <VStack gap={3}>
        <ClickableCard label={`${poster.title} — choose a size`} padding={0} onClick={() => openPoster(poster.id)}>
          <AspectRatio ratio={POSTER_RATIO} fit="cover">
            <Image
              src={poster.image}
              alt={poster.alt}
              fill
              placeholder="blur"
              sizes="(min-width: 1080px) 360px, (min-width: 640px) 45vw, 50vw"
              className={styles.poster}
            />
          </AspectRatio>
        </ClickableCard>
        <VStack gap={1}>
          <Text type="supporting" weight="semibold" className={styles.kicker}>
            <Thai>{poster.thai}</Thai>
          </Text>
          <Heading level={3} id={titleId}>
            {poster.title}
          </Heading>
          <HStack gap={2} vAlign="center" wrap="wrap">
            <Text type="supporting" color="secondary">
              {poster.place} · {poster.year}
            </Text>
            {poster.series === "Archive reprint" ? <Badge label="Archive" variant="yellow" /> : null}
          </HStack>
        </VStack>
      </VStack>
      <VStack gap={2}>
        <Text weight="semibold" hasTabularNumbers>
          From {formatPrice(FROM_PRICE)}
        </Text>
        <Button label="Choose size" variant="secondary" width="100%" onClick={() => openPoster(poster.id)} />
      </VStack>
    </VStack>
  );
}

export function Catalog() {
  return (
    <HStack as="section" id="cards" aria-labelledby="cards-title" justify="center" className={styles.anchor}>
      <VStack gap={8} width="100%" maxWidth={1200} paddingInline={4} paddingBlock={10}>
        <VStack gap={2} maxWidth={560}>
          <Text type="label" weight="semibold" className={styles.kicker}>
            <Thai>ใบปิดมวย</Thai> · <Text as="span" type="inherit" className={styles.tracked}>The cards</Text>
          </Text>
          <Heading level={2} id="cards-title" textWrap="balance">
            Six nights in the ring
          </Heading>
          <Text color="secondary" textWrap="pretty">
            From an 1865 bout in Siam to a Friday card in Patong. Every print shares one A-series ratio, so the art is
            never cropped — A4 to A1, printed to order.
          </Text>
        </VStack>
        <Grid columns={{ minWidth: 152, max: 3 }} columnGap={4} rowGap={8}>
          {POSTERS.map(poster => (
            <PosterTile key={poster.id} poster={poster} />
          ))}
        </Grid>
      </VStack>
    </HStack>
  );
}
