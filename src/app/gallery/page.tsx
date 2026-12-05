import type { Metadata } from "next";
import Image from "next/image";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Link } from "@astryxdesign/core/Link";
import { Card } from "@astryxdesign/core/Card";
import { JsonLd } from "@/components/seo/JsonLd";
import { GALLERY_ITEMS, GALLERY_PATH, type GalleryItem } from "@/data/gallery";
import { posterFor, posterPath } from "@/data/posters";
import { SITE_NAME, pageMetadata } from "@/data/site";
import { galleryJsonLd } from "@/lib/structured-data";
import { Thai } from "@/components/shop/Thai";
import styles from "@/components/shop/shop.module.css";

const TITLE = "Gallery";

const DESCRIPTION =
  "Real photos of Ring Cards prints on walls and in packaging. Vintage-inspired original Muay Thai fight-magazine artwork.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  ...pageMetadata({ path: GALLERY_PATH, title: `${TITLE} | ${SITE_NAME}`, description: DESCRIPTION }),
};

function GalleryFigure({ item }: { item: GalleryItem }) {
  const poster = posterFor(item.posterId);
  if (!poster) return null;
  const posterHref = posterPath(poster);

  return (
    <VStack as="figure" gap={0}>
      <Card padding={3}>
        <VStack gap={3}>
          <Link href={posterHref} display="block">
            <Image
              src={item.imagePath}
              alt={item.alt}
              width={item.width}
              height={item.height}
              sizes="(min-width: 900px) min(48vw, 560px), 100vw"
              style={{ width: "100%", height: "auto", objectFit: "contain" }}
            />
          </Link>
          <Text as="p" display="block" type="supporting" textWrap="pretty">
            {item.caption}{" "}
            <Link href={posterHref} hasUnderline type="supporting">
              {poster.title}
            </Link>
            {item.shot === "wall" ? (
              <>
                {" · "}
                <Link href="/collections/muay-thai-gym-wall-art" hasUnderline type="supporting">
                  Gym wall art
                </Link>
                {" · "}
                <Link href="/collections/muay-thai-home-gym-posters" hasUnderline type="supporting">
                  Home gym posters
                </Link>
              </>
            ) : null}
          </Text>
        </VStack>
      </Card>
    </VStack>
  );
}

function GallerySection({ title, items }: { title: string; items: readonly GalleryItem[] }) {
  if (items.length === 0) return null;
  const sectionId = title.replace(/\s+/g, "-").toLowerCase();

  return (
    <VStack as="section" gap={4} aria-labelledby={sectionId}>
      <Heading level={2} id={sectionId} textWrap="balance">
        {title}
      </Heading>
      <Grid columns={{ minWidth: 280, max: 2 }} columnGap={6} rowGap={6} align="start">
        {items.map(item => (
          <GalleryFigure key={item.id} item={item} />
        ))}
      </Grid>
    </VStack>
  );
}

export default function GalleryPage() {
  const wallShots = GALLERY_ITEMS.filter(item => item.shot === "wall");
  const wrapShots = GALLERY_ITEMS.filter(item => item.shot === "wrap");

  return (
    <>
      <JsonLd data={galleryJsonLd()} />
      <HStack as="main" justify="center">
        <VStack width="100%" maxWidth={1200} paddingInline={4} paddingBlockStart={8} paddingBlockEnd={10} gap={10}>
          <VStack gap={3} maxWidth={640}>
            <Text type="label" weight="semibold" className={styles.kicker}>
              <Thai>ห้องจริง</Thai> ·{" "}
              <Text as="span" type="inherit" className={styles.tracked}>
                In the room
              </Text>
            </Text>
            <Heading level={1} textWrap="balance">
              Ring Cards in the room
            </Heading>
            <Text as="p" display="block" textWrap="pretty">
              Photos from real orders: framed prints on wood paneling and sheets in plastic wrap on the mailer. These are
              the same seventeen covers you can order in the shop. Covers for a training corner at home are in{" "}
              <Link href="/collections/muay-thai-home-gym-posters" hasUnderline>
                Muay Thai home gym posters
              </Link>
              .
            </Text>
          </VStack>

          <GallerySection title="On the wall" items={wallShots} />
          <GallerySection title="In the mailer" items={wrapShots} />
        </VStack>
      </HStack>
    </>
  );
}