"use client";

import Image from "next/image";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Icon } from "@astryxdesign/core/Icon";
import { ClickableCard } from "@astryxdesign/core/ClickableCard";
import { AspectRatio } from "@astryxdesign/core/AspectRatio";
import { ArrowDownIcon } from "@heroicons/react/20/solid";
import { POSTER_RATIO, POSTERS, SIZES, formatPrice } from "@/data/posters";
import { Thai } from "./Thai";
import styles from "./shop.module.css";

const FROM_PRICE = Math.min(...SIZES.map(size => size.price));

/** Eight covers pasted up like a newsstand wall; each one opens its product page. */
function CoverWall() {
  return (
    <Grid columns={4} gap={2} className={styles.wall}>
      {POSTERS.map(poster => (
        <ClickableCard
          key={poster.id}
          label={`${poster.title} — view print`}
          href={`/poster/${poster.id}`}
          padding={0}
          className={styles.wallItem}>
          <AspectRatio ratio={POSTER_RATIO} fit="cover">
            <Image
              src={poster.image}
              alt=""
              fill
              placeholder="blur"
              loading="eager"
              sizes="(min-width: 1080px) 130px, (min-width: 640px) 12vw, 22vw"
            />
          </AspectRatio>
        </ClickableCard>
      ))}
    </Grid>
  );
}

export function Hero() {
  return (
    <HStack as="section" id="top" aria-labelledby="hero-title" justify="center" className={styles.hero}>
      <VStack width="100%" maxWidth={1200} paddingInline={4} paddingBlockStart={6} paddingBlockEnd={10}>
        <Grid columns={{ minWidth: 300, max: 2 }} columnGap={10} rowGap={6} align="center">
          <CoverWall />
          <VStack gap={5}>
            <Text type="label" weight="semibold" className={`${styles.kicker} ${styles.fadeUp}`}>
              <Thai>โปสเตอร์มวยไทย</Thai> · <Text as="span" type="inherit" className={styles.tracked}>Fight card prints</Text>
            </Text>
            <Heading level={1} id="hero-title" className={styles.wordmark}>
              <Text as="span" type="inherit" className={styles.wordLine}>
                Ring
              </Text>
              <Text as="span" type="inherit" className={`${styles.wordLine} ${styles.wordAccent}`}>
                Cards
              </Text>
            </Heading>
            <VStack gap={5} maxWidth={440} className={styles.fadeUp}>
              <Text type="large" weight="semibold" textWrap="pretty">
                Thai fight magazines and stadium cards, printed A4 to A1.
              </Text>
              <HStack gap={4} vAlign="center" wrap="wrap">
                <Button
                  label="Shop the cards"
                  variant="primary"
                  size="lg"
                  href="#cards"
                  endContent={<Icon icon={ArrowDownIcon} color="inherit" />}
                />
                <Card variant="pink" padding={2} className={styles.sticker}>
                  <Text weight="bold" hasTabularNumbers className={styles.tracked}>
                    From {formatPrice(FROM_PRICE)}
                  </Text>
                </Card>
              </HStack>
            </VStack>
          </VStack>
        </Grid>
      </VStack>
    </HStack>
  );
}
