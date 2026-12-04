import { VStack } from "@astryxdesign/core/Layout";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Link } from "@astryxdesign/core/Link";
import { SizeComparisonTable } from "@/components/journal/SizeComparisonTable";
import type { JournalArticle, JournalParagraph } from "@/data/journal";

function Paragraph({ paragraph }: { paragraph: JournalParagraph }) {
  return (
    <Text as="p" display="block" textWrap="pretty">
      {typeof paragraph === "string"
        ? paragraph
        : paragraph.map((part, index) =>
            typeof part === "string" ? (
              part
            ) : (
              <Link key={index} href={part.href} hasUnderline>
                {part.label}
              </Link>
            ),
          )}
    </Text>
  );
}

export function JournalBody({ article }: { article: JournalArticle }) {
  return (
    <VStack gap={8}>
      {article.blocks.map((block, blockIndex) => (
        <VStack key={blockIndex} as="section" gap={3}>
          {block.heading ? (
            <Heading level={2} textWrap="balance">
              {block.heading}
            </Heading>
          ) : null}
          {(block.paragraphs ?? []).map((paragraph, index) => (
            <Paragraph key={index} paragraph={paragraph} />
          ))}
          {block.sizeComparisonTable ? <SizeComparisonTable /> : null}
        </VStack>
      ))}
    </VStack>
  );
}
