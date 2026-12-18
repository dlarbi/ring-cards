"use client";

import Image from "next/image";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Grid } from "@astryxdesign/core/Grid";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Icon } from "@astryxdesign/core/Icon";
import { Link } from "@astryxdesign/core/Link";
import { AspectRatio } from "@astryxdesign/core/AspectRatio";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { ArrowDownIcon } from "@heroicons/react/20/solid";
import { FROM_PRICE, HERO_POSTERS, formatPrice, posterRatio } from "@/data/posters";
import { Thai } from "./Thai";
import styles from "./shop.module.css";

/** The covers pasted up like a newsstand wall, three to a row; each one opens its product page. */
function CoverWall() {
  return (
    <HStack gap={3} wrap="wrap" justify="center" vAlign="center" className={styles.wall}>
      {HERO_POSTERS.map(poster => (
        <Card key={poster.id} padding={0} className={`${styles.wallItem} ${styles.coverFrame}`}>
          <AspectRatio ratio={posterRatio(poster)} fit="cover">
            <Image
              src={poster.image}
              alt=""
              fill
              placeholder="blur"
              loading="eager"
              sizes="(min-width: 640px) 180px, 30vw"
            />
            <Link href={`/poster/${poster.id}`} color="inherit" display="block" className={styles.stretchedLink}>
              <VisuallyHidden>{poster.title}, view print</VisuallyHidden>
            </Link>
          </AspectRatio>
        </Card>
      ))}
    </HStack>
  );
}

export function Hero() {
  return (
    <HStack as="section" id="top" aria-labelledby="hero-title" justify="center" className={styles.hero}>
      <VStack width="100%" maxWidth={1200} paddingInline={4} paddingBlockStart={6} paddingBlockEnd={10}>
        <Grid columns={{ minWidth: 300, max: 2 }} columnGap={10} rowGap={6} align="center">
          <CoverWall />
          <VStack gap={5}>
            <Text as="div" type="label" weight="semibold" className={`${styles.kicker} ${styles.fadeUp}`}>
              <Thai>โปสเตอร์มวยไทย</Thai> ·{" "}
              <Text as="h1" type="inherit" id="hero-title" className={`${styles.tracked} ${styles.heroHeading}`}>
                Vintage-Inspired Muay Thai Posters
              </Text>
            </Text>
            {/* The brand mark keeps its look; the line above is the page heading. */}
            <Text as="p" type="inherit" display="block" className={styles.wordmark}>
              <Text as="span" type="inherit" className={styles.wordLine}>
                Ring
              </Text>
              <Text as="span" type="inherit" className={`${styles.wordLine} ${styles.wordAccent}`}>
                Cards
              </Text>
            </Text>
            <VStack gap={5} maxWidth={440} className={styles.fadeUp}>
              <Text type="large" weight="semibold" textWrap="pretty">
                Original vintage-inspired Muay Thai wall art, styled as Thai fight-magazine covers. Printed A4 to 30 × 40″,
                framed or unframed.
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
