import type { Metadata } from "next";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Link } from "@astryxdesign/core/Link";
import { JsonLd } from "@/components/seo/JsonLd";
import { GalleryWall } from "@/components/shop/GalleryWall";
import { GALLERY_PATH } from "@/data/gallery";
import { POSTERS } from "@/data/posters";
import { SITE_NAME, pageMetadata } from "@/data/site";
import { galleryJsonLd } from "@/lib/structured-data";
import { Thai } from "@/components/shop/Thai";
import styles from "@/components/shop/shop.module.css";

const TITLE = "Gallery";

const DESCRIPTION =
  "Browse Ring Cards prints: framed covers and real photos of orders on walls and in packaging. Vintage-inspired original Muay Thai fight-magazine artwork.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  ...pageMetadata({ path: GALLERY_PATH, title: `${TITLE} | ${SITE_NAME}`, description: DESCRIPTION }),
};

export default function GalleryPage() {
  return (
    <>
      <JsonLd data={galleryJsonLd()} />
      <HStack as="main" justify="center">
        <VStack width="100%" maxWidth={1200} paddingInline={4} paddingBlockStart={6} paddingBlockEnd={10} gap={5}>
          <VStack gap={2} maxWidth={520}>
            <Text type="label" weight="semibold" className={styles.kicker}>
              <Thai>ห้องจริง</Thai> ·{" "}
              <Text as="span" type="inherit" className={styles.tracked}>
                Gallery
              </Text>
            </Text>
            <Heading level={1} textWrap="balance">
              Ring Cards in the room
            </Heading>
            <Text as="p" display="block" type="supporting" textWrap="pretty">
              {POSTERS.length} framed covers and real order photos. Tap to zoom.{" "}
              <Link href="/collections/muay-thai-home-gym-posters" hasUnderline type="supporting">
                Home gym posters
              </Link>
            </Text>
          </VStack>

          <GalleryWall />
        </VStack>
      </HStack>
    </>
  );
}
