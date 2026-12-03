import { VStack } from "@astryxdesign/core/Layout";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { HStack } from "@astryxdesign/core/Layout";
import type { JournalArticle } from "@/data/journal";
import { posterFor, posterPath } from "@/data/posters";
import { PosterTile } from "@/components/shop/Catalog";

export function JournalRelated({ article }: { article: JournalArticle }) {
  const posters = article.relatedPosterIds.map(id => posterFor(id)).filter(Boolean);

  return (
    <VStack as="section" gap={4} aria-labelledby="journal-related" width="100%">
      <Heading level={2} id="journal-related">
        Shop related prints
      </Heading>
      {posters.length > 0 ? (
        <Grid columns={{ minWidth: 152, max: 2 }} columnGap={4} rowGap={6} align="start">
          {posters.map(poster => (
            <PosterTile key={poster!.id} poster={poster!} href={posterPath(poster!)} />
          ))}
        </Grid>
      ) : null}
      {article.related.length > 0 ? (
        <HStack gap={3} wrap="wrap">
          {article.related.map(item => (
            <Link key={item.href} href={item.href} hasUnderline>
              {item.label}
            </Link>
          ))}
        </HStack>
      ) : null}
    </VStack>
  );
}