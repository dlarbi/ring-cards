"use client";

import Image from "next/image";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { Card } from "@astryxdesign/core/Card";
import { Link } from "@astryxdesign/core/Link";
import { AspectRatio } from "@astryxdesign/core/AspectRatio";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { FROM_PRICE, POSTERS, formatPrice, posterRatio, type Poster } from "@/data/posters";
import { HomepageProductsPromo } from "./HomepageProductsPromo";
import { useShop } from "./ShopProvider";
import { Thai } from "./Thai";
import styles from "./shop.module.css";

const COUNT_WORDS = [
  "No",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
];

/** The catalog's size in words, so the line under the heading follows the catalog. */
const COVER_COUNT = COUNT_WORDS[POSTERS.length] ?? String(POSTERS.length);

export type PosterTileProps = {
  poster: Poster;
  /** When set, the tile links here (e.g. a collection's variant URL) and does not open the size sheet. */
  href?: string;
  /** Replaces the catalog-wide "From" price line. */
  priceLabel?: string;
};

export function PosterTile({ poster, href: hrefOverride, priceLabel }: PosterTileProps) {
  const { openPoster } = useShop();
  const defaultHref = `/poster/${poster.id}`;
  const href = hrefOverride ?? defaultHref;
  const opensSizeSheet = href === defaultHref;

  return (
    <Card padding={0} height="100%" className={styles.tile}>
      <VStack height="100%" justify="between">
        <AspectRatio ratio={posterRatio(poster)} fit="cover" className={styles.coverFrame}>
          <Image
            src={poster.image}
            alt={poster.alt}
            fill
            placeholder="blur"
            sizes="(min-width: 1080px) 230px, (min-width: 640px) 25vw, 50vw"
            className={styles.poster}
          />
          <Link href={href} color="inherit" display="block" className={styles.stretchedLink}>
            <VisuallyHidden>{poster.title}, view print</VisuallyHidden>
          </Link>
        </AspectRatio>
        <VStack gap={3} paddingInline={3} paddingBlock={3} height="100%" justify="between">
          <VStack gap={1}>
            <Text type="supporting" weight="semibold" className={styles.kicker}>
              {poster.number} · <Thai>{poster.thai}</Thai>
            </Text>
            <Link href={href} color="inherit" type="inherit" className={styles.coverLink}>
              <Heading level={3}>{poster.title}</Heading>
            </Link>
            <HStack gap={2} vAlign="center" wrap="wrap">
              <Text type="supporting" color="secondary">
                {poster.place} · {poster.date}
              </Text>
              {poster.series === "Stadium card" ? <Badge label="Stadium" variant="cyan" /> : null}
            </HStack>
          </VStack>
          <VStack gap={2}>
            <Text weight="bold" hasTabularNumbers>
              {priceLabel ?? `From ${formatPrice(FROM_PRICE)}`}
            </Text>
            {/* href keeps the control useful if client JS hasn't hydrated; onClick opens the size sheet when it has. */}
            <Button
              label="Choose size"
              variant="secondary"
              width="100%"
              href={href}
              onClick={
                opensSizeSheet
                  ? event => {
                      event.preventDefault();
                      openPoster(poster.id);
                    }
                  : undefined
              }
            />
          </VStack>
        </VStack>
      </VStack>
    </Card>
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
            Muay Thai fight posters
          </Heading>
          <Text color="secondary" textWrap="pretty">
            {COVER_COUNT} original vintage-inspired {POSTERS.length === 1 ? "design" : "designs"}.
          </Text>
          <Text type="supporting" textWrap="pretty">
            Shop by room:{" "}
            <Link href="/collections/framed-muay-thai-posters" hasUnderline type="supporting">
              Framed posters
            </Link>
            {" · "}
            <Link href="/collections/muay-thai-gym-wall-art" hasUnderline type="supporting">
              Gym wall art
            </Link>
            {" · "}
            <Link href="/collections/muay-thai-gifts" hasUnderline type="supporting">
              Gifts
            </Link>
          </Text>
          <Text type="supporting" textWrap="pretty">
            <Link href="/gallery" hasUnderline type="supporting">
              See real photos
            </Link>
          </Text>
        </VStack>
        <HomepageProductsPromo />
        <Grid columns={{ minWidth: 152, max: 5 }} columnGap={4} rowGap={6}>
          {POSTERS.map(poster => (
            <PosterTile key={poster.id} poster={poster} />
          ))}
        </Grid>
      </VStack>
    </HStack>
  );
}
