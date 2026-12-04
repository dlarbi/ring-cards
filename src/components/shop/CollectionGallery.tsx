import Image from "next/image";
import { VStack } from "@astryxdesign/core/Layout";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Link } from "@astryxdesign/core/Link";
import { Card } from "@astryxdesign/core/Card";
import type { Collection } from "@/data/collections";
import { GALLERY_ITEMS } from "@/data/gallery";
import { posterFor, posterPath } from "@/data/posters";

/** Live gallery photos reused on a collection page (no new image files). */
export function CollectionGallery({ collection }: { collection: Collection }) {
  if (!collection.galleryShots?.length) return null;

  const shots = collection.galleryShots.flatMap(shot => {
    const item = GALLERY_ITEMS.find(entry => entry.id === shot.galleryId);
    if (!item) return [];
    return [{ item, caption: shot.caption ?? item.caption }];
  });
  if (shots.length === 0) return null;

  return (
    <VStack as="section" gap={4} aria-labelledby="collection-photos" width="100%">
      <Heading level={2} id="collection-photos">
        On the wall
      </Heading>
      <Grid columns={{ minWidth: 280, max: 2 }} columnGap={6} rowGap={6} align="start">
        {shots.map(({ item, caption }) => {
          const poster = posterFor(item.posterId);
          const posterHref = poster ? posterPath(poster) : undefined;
          return (
            <VStack key={item.id} as="figure" gap={0}>
              <Card padding={3}>
                <VStack gap={3}>
                  {posterHref ? (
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
                  ) : (
                    <Image
                      src={item.imagePath}
                      alt={item.alt}
                      width={item.width}
                      height={item.height}
                      sizes="(min-width: 900px) min(48vw, 560px), 100vw"
                      style={{ width: "100%", height: "auto", objectFit: "contain" }}
                    />
                  )}
                  <Text as="p" display="block" type="supporting" textWrap="pretty">
                    {caption}
                    {poster && posterHref ? (
                      <>
                        {" "}
                        <Link href={posterHref} hasUnderline type="supporting">
                          {poster.title}
                        </Link>
                      </>
                    ) : null}
                  </Text>
                </VStack>
              </Card>
            </VStack>
          );
        })}
      </Grid>
    </VStack>
  );
}
