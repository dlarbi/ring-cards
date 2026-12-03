import { VStack } from "@astryxdesign/core/Layout";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Link } from "@astryxdesign/core/Link";
import type { JournalArticle, JournalLink } from "@/data/journal";

function InlineLinks({ lead, links, tail }: { lead: string; links: readonly JournalLink[]; tail?: string }) {
  return (
    <Text as="p" display="block" textWrap="pretty">
      {lead}
      {links.map((item, index) => (
        <Text key={item.href} as="span" display="inline">
          {index > 0 ? ", " : null}
          <Link href={item.href} hasUnderline>
            {item.label}
          </Link>
        </Text>
      ))}
      {tail ?? ""}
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
          {block.paragraphs.map((paragraph, index) =>
            typeof paragraph === "string" ? (
              <Text key={index} as="p" display="block" textWrap="pretty">
                {paragraph}
              </Text>
            ) : (
              <InlineLinks key={index} lead={paragraph.lead} links={paragraph.links} tail={paragraph.tail} />
            ),
          )}
        </VStack>
      ))}
    </VStack>
  );
}