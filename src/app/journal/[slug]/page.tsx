import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Link } from "@astryxdesign/core/Link";
import { Divider } from "@astryxdesign/core/Divider";
import { JsonLd } from "@/components/seo/JsonLd";
import { JournalBody } from "@/components/journal/JournalBody";
import { JournalLeadMedia } from "@/components/journal/JournalLead";
import { JournalRelated } from "@/components/journal/JournalRelated";
import { JOURNAL_ARTICLES, journalArticleFor, journalArticlePath } from "@/data/journal";
import { SITE_NAME, pageMetadata } from "@/data/site";
import { journalArticleJsonLd } from "@/lib/structured-data";

export const ensureStatic = "navigation";

export function generateStaticParams() {
  return JOURNAL_ARTICLES.map(article => ({ slug: article.slug }));
}

export async function generateMetadata({ params }: PageProps<"/journal/[slug]">): Promise<Metadata> {
  const article = journalArticleFor((await params).slug);
  if (!article) return {};
  return {
    title: article.title,
    description: article.description,
    ...pageMetadata({
      path: journalArticlePath(article.slug),
      title: `${article.title} | ${SITE_NAME}`,
      description: article.description,
    }),
  };
}

export default async function JournalArticlePage({ params }: PageProps<"/journal/[slug]">) {
  const article = journalArticleFor((await params).slug);
  if (!article) notFound();

  return (
    <>
      <JsonLd data={journalArticleJsonLd(article)} />
      <HStack as="main" justify="center">
        <VStack width="100%" maxWidth={1200} paddingInline={4} paddingBlockStart={8} paddingBlockEnd={10} gap={10}>
          <VStack gap={6} maxWidth={680} width="100%">
            <VStack gap={3}>
              <Text type="supporting">
                <Link href="/journal" hasUnderline type="supporting">
                  Journal
                </Link>
              </Text>
              <Heading level={1} textWrap="balance">
                {article.h1}
              </Heading>
            </VStack>

            <JournalLeadMedia lead={article.lead} />

            <JournalBody article={article} />
          </VStack>

          <Divider />

          <JournalRelated article={article} />
        </VStack>
      </HStack>
    </>
  );
}