import type { Metadata } from "next";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { JsonLd } from "@/components/seo/JsonLd";
import { JOURNAL_ARTICLES, JOURNAL_PATH } from "@/data/journal";
import { SITE_NAME, pageMetadata } from "@/data/site";
import { journalIndexJsonLd } from "@/lib/structured-data";
import { Thai } from "@/components/shop/Thai";
import { JournalArticleCard } from "@/components/journal/JournalArticleCard";
import styles from "@/components/shop/shop.module.css";

const TITLE = "Journal";

const DESCRIPTION =
  "Ring Cards journal: poster sizes, framed or unframed prints, a buying checklist, original magazines vs new prints, and the vintage-inspired Thai fight-magazine look.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  ...pageMetadata({ path: JOURNAL_PATH, title: `${TITLE} | ${SITE_NAME}`, description: DESCRIPTION }),
};

export default function JournalIndexPage() {
  return (
    <>
      <JsonLd data={journalIndexJsonLd()} />
      <HStack as="main" justify="center">
        <VStack width="100%" maxWidth={1200} paddingInline={4} paddingBlockStart={8} paddingBlockEnd={10} gap={8}>
          <VStack gap={3} maxWidth={640}>
            <Text type="label" weight="semibold" className={styles.kicker}>
              <Thai>บทความ</Thai> ·{" "}
              <Text as="span" type="inherit" className={styles.tracked}>
                Journal
              </Text>
            </Text>
            <Heading level={1} textWrap="balance">
              Journal
            </Heading>
            <Text textWrap="pretty">
              Notes on sizing, framing, buying checks, and cover layout for the seventeen vintage-inspired prints in the
              shop.
            </Text>
          </VStack>

          <VStack as="ul" gap={0} padding={0} width="100%">
            <Grid columns={{ minWidth: 260, max: 3 }} columnGap={4} rowGap={6}>
              {JOURNAL_ARTICLES.map(article => (
                <VStack key={article.slug} as="li">
                  <JournalArticleCard article={article} />
                </VStack>
              ))}
            </Grid>
          </VStack>
        </VStack>
      </HStack>
    </>
  );
}