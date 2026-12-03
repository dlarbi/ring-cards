import type { Metadata } from "next";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Link } from "@astryxdesign/core/Link";
import { Divider } from "@astryxdesign/core/Divider";
import { JsonLd } from "@/components/seo/JsonLd";
import { JOURNAL_ARTICLES, JOURNAL_PATH, journalArticlePath } from "@/data/journal";
import { SITE_NAME, pageMetadata } from "@/data/site";
import { journalIndexJsonLd } from "@/lib/structured-data";

const TITLE = "Journal";

const DESCRIPTION =
  "Ring Cards journal: how to choose poster sizes, framed or unframed prints, and the vintage-inspired Thai fight-magazine look in the shop catalog.";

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
        <VStack width="100%" maxWidth={720} paddingInline={4} paddingBlockStart={8} paddingBlockEnd={10} gap={8}>
          <VStack gap={3}>
            <Heading level={1} textWrap="balance">
              Journal
            </Heading>
            <Text color="secondary" textWrap="pretty">
              Short guides drawn from the Ring Cards catalog — sizes, framing, and the fight-magazine cover style behind
              the thirteen prints. No fight history or venue names; only what we sell.
            </Text>
          </VStack>
          <VStack gap={6} as="ul" padding={0}>
            {JOURNAL_ARTICLES.map(article => (
              <VStack key={article.slug} as="li" gap={2}>
                <Link href={journalArticlePath(article.slug)} color="inherit" type="inherit">
                  <Heading level={2}>
                    {article.title}
                  </Heading>
                </Link>
                <Text color="secondary" textWrap="pretty">
                  {article.description}
                </Text>
                <Divider />
              </VStack>
            ))}
          </VStack>
        </VStack>
      </HStack>
    </>
  );
}