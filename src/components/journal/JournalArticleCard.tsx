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

export function JournalArticleCard({ article }: { article: JournalArticle }) {
  const poster = posterFor(article.indexPosterId);
  if (!poster) return null;
  const href = journalArticlePath(article.slug);

  return (
    <Card padding={0} height="100%" className={styles.tile}>
      <Link href={href} color="inherit" display="block" className={styles.stretchedLink}>
        <VStack height="100%" justify="between">
          <AspectRatio ratio={posterRatio(poster)} fit="contain" className={styles.coverFrame}>
            <Image
              src={poster.image}
              alt=""
              fill
              placeholder="blur"
              sizes="(min-width: 900px) 360px, 85vw"
              className={styles.poster}
              style={{ objectFit: "contain" }}
            />
            <VisuallyHidden>{article.title}, read article</VisuallyHidden>
          </AspectRatio>
          <VStack gap={2} paddingInline={3} paddingBlock={3}>
            <Heading level={2} textWrap="balance">
              {article.title}
            </Heading>
            <Text textWrap="pretty">{article.description}</Text>
          </VStack>
        </VStack>
      </Link>
    </Card>
  );
}