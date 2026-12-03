import Image from "next/image";
import { VStack } from "@astryxdesign/core/Layout";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Card } from "@astryxdesign/core/Card";
import { Link } from "@astryxdesign/core/Link";
import { AspectRatio } from "@astryxdesign/core/AspectRatio";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import type { JournalArticle } from "@/data/journal";
import { journalArticlePath } from "@/data/journal";
import { posterFor, posterRatio } from "@/data/posters";
import styles from "@/components/shop/shop.module.css";

/** Built like the "More covers" cards on a product page: the cover, the text, and one link laid over the whole card. */
export function JournalArticleCard({ article }: { article: JournalArticle }) {
  const poster = posterFor(article.indexPosterId);
  if (!poster) return null;

  return (
    <Card padding={0} height="100%" className={styles.coverFrame}>
      <AspectRatio ratio={posterRatio(poster)} fit="cover">
        <Image src={poster.image} alt="" fill placeholder="blur" sizes="(min-width: 900px) 380px, 100vw" />
      </AspectRatio>
      <VStack gap={2} paddingInline={3} paddingBlock={3}>
        <Heading level={2} textWrap="balance">
          {article.title}
        </Heading>
        <Text textWrap="pretty">{article.description}</Text>
        <Text weight="bold" className={styles.kicker}>
          Read the article
        </Text>
      </VStack>
      <Link href={journalArticlePath(article.slug)} color="inherit" display="block" className={styles.stretchedLink}>
        <VisuallyHidden>{article.title}</VisuallyHidden>
      </Link>
    </Card>
  );
}
