import type { Metadata } from "next";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Link } from "@astryxdesign/core/Link";
import { Card } from "@astryxdesign/core/Card";
import { Button } from "@astryxdesign/core/Button";
import { JsonLd } from "@/components/seo/JsonLd";
import { JOURNAL_ARTICLES, JOURNAL_PATH, journalArticlePath } from "@/data/journal";
import { SITE_NAME, pageMetadata } from "@/data/site";
import { journalIndexJsonLd } from "@/lib/structured-data";
import { Thai } from "@/components/shop/Thai";
import styles from "@/components/shop/shop.module.css";

const TITLE = "Journal";

const DESCRIPTION =
  "Ring Cards journal: poster sizes, framed or unframed prints, and the vintage-inspired Thai fight-magazine look in the catalog.";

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
            <Text color="secondary" textWrap="pretty">
              Short notes on sizes, framing, and cover layout. All thirteen prints in the catalog. No fight history or
              venue names.
            </Text>
          </VStack>

          <VStack as="ul" gap={4} padding={0}>
            {JOURNAL_ARTICLES.map(article => (
              <VStack key={article.slug} as="li">
                <Card padding={4}>
                <VStack gap={3}>
                  <Heading level={2} textWrap="balance">
                    <Link href={journalArticlePath(article.slug)} color="inherit" type="inherit">
                      {article.title}
                    </Link>
                  </Heading>
                  <Text color="secondary" textWrap="pretty">
                    {article.description}
                  </Text>
                  <HStack>
                    <Button
                      label="Read article"
                      variant="secondary"
                      size="sm"
                      href={journalArticlePath(article.slug)}
                      width="fit"
                    />
                  </HStack>
                </VStack>
                </Card>
              </VStack>
            ))}
          </VStack>
        </VStack>
      </HStack>
    </>
  );
}