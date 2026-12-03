import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import type { JournalArticle } from "@/data/journal";
import { posterFor, type Poster } from "@/data/posters";
import { PosterTile } from "@/components/shop/Catalog";

/** The posters an article talks about, as the same tiles and grid the collection pages use. */
export function JournalRelated({ article }: { article: JournalArticle }) {
  const posters = article.relatedPosterIds
    .map(id => posterFor(id))
    .filter((poster): poster is Poster => poster !== undefined);

  return (
    <VStack as="section" gap={4} aria-labelledby="journal-related" width="100%">
      <Heading level={2} id="journal-related">
        Shop related prints
      </Heading>
      <Grid columns={{ minWidth: 152, max: 5 }} columnGap={4} rowGap={6}>
        {posters.map(poster => (
          <PosterTile key={poster.id} poster={poster} />
        ))}
      </Grid>
      <HStack gap={3} wrap="wrap">
        {article.related.map(item => (
          <Link key={item.href} href={item.href} hasUnderline>
            {item.label}
          </Link>
        ))}
      </HStack>
    </VStack>
  );
}
