import type { Metadata } from "next";
import Image from "next/image";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Link } from "@astryxdesign/core/Link";
import { AspectRatio } from "@astryxdesign/core/AspectRatio";
import { JsonLd } from "@/components/seo/JsonLd";
import { GALLERY_ITEMS, GALLERY_PATH } from "@/data/gallery";
import { posterFor, posterPath } from "@/data/posters";
import { SITE_NAME, pageMetadata } from "@/data/site";
import { galleryJsonLd } from "@/lib/structured-data";

const TITLE = "Gallery";

const DESCRIPTION =
  "Real photos of Ring Cards prints on walls and in packaging. Vintage-inspired original Muay Thai fight-magazine artwork — not catalog mockups.";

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
        <VStack width="100%" maxWidth={960} paddingInline={4} paddingBlockStart={8} paddingBlockEnd={10} gap={8}>
          <VStack gap={3} maxWidth={640}>
            <Heading level={1} textWrap="balance">
              Ring Cards in the room
            </Heading>
            <Text as="p" display="block" textWrap="pretty">
              Real photos of prints and packaging from Ring Cards orders. The designs are vintage-inspired original
              artwork — the same seven covers in the shop, photographed on a wall or in wrap on the mailer.
            </Text>
          </VStack>

          <Grid columns={{ minWidth: 280, max: 2 }} columnGap={6} rowGap={8}>
            {GALLERY_ITEMS.map(item => {
              const poster = posterFor(item.posterId);
              if (!poster) return null;
              const posterHref = posterPath(poster);

              return (
                <VStack key={item.id} as="figure" gap={3}>
                  <AspectRatio ratio={4 / 3} fit="cover">
                    <Link href={posterHref} display="block">
                      <Image
                        src={item.imagePath}
                        alt={item.alt}
                        fill
                        sizes="(min-width: 720px) 440px, 100vw"
                      />
                    </Link>
                  </AspectRatio>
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
                      </>
                    ) : null}
                  </Text>
                </VStack>
              );
            })}
          </Grid>
        </VStack>
      </HStack>
    </>
  );
}