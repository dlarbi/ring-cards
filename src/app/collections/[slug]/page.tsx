import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Grid } from "@astryxdesign/core/Grid";
import { JsonLd } from "@/components/seo/JsonLd";
import { CollectionTrack } from "@/components/shop/CollectionTrack";
import { PosterTile } from "@/components/shop/Catalog";
import {
  COLLECTION_SLUGS,
  collectionFor,
  collectionPath,
  collectionPosters,
  collectionTileHref,
  type Collection,
} from "@/data/collections";
import { SITE_NAME, pageMetadata } from "@/data/site";
import { collectionJsonLd } from "@/lib/structured-data";

export const ensureStatic = "navigation";

export function generateStaticParams() {
  return COLLECTION_SLUGS.map(slug => ({ slug }));
}

function metadataFor(collection: Collection): Metadata {
  return {
    title: collection.title,
    description: collection.description,
    ...pageMetadata({
      path: collectionPath(collection),
      title: `${collection.title} | ${SITE_NAME}`,
      description: collection.description,
    }),
  };
}

export async function generateMetadata({ params }: PageProps<"/collections/[slug]">): Promise<Metadata> {
  const collection = collectionFor((await params).slug);
  return collection ? metadataFor(collection) : {};
}

export default async function CollectionPage({ params }: PageProps<"/collections/[slug]">) {
  const collection = collectionFor((await params).slug);
  if (!collection) notFound();

  return (
  <>
    <JsonLd data={collectionJsonLd(collection)} />
    <CollectionTrack collection={collection} />
    <HStack as="main" justify="center">
      <VStack width="100%" maxWidth={1200} paddingInline={4} paddingBlockStart={8} paddingBlockEnd={10} gap={8}>
        <VStack gap={3} maxWidth={640}>
          <Heading level={1} textWrap="balance">
            {collection.h1}
          </Heading>
          <Text color="secondary" textWrap="pretty">
            {collection.intro}
          </Text>
        </VStack>
        <Grid columns={{ minWidth: 152, max: 5 }} columnGap={4} rowGap={6}>
          {collectionPosters.map(poster => (
            <PosterTile
              key={poster.id}
              poster={poster}
              href={collectionTileHref(poster, collection)}
              priceLabel={collection.tilePriceLabel}
            />
          ))}
        </Grid>
      </VStack>
    </HStack>
  </>
  );
}