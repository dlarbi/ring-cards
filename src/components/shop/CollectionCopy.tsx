import { VStack } from "@astryxdesign/core/Layout";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Link } from "@astryxdesign/core/Link";
import type { CollectionParagraph, CollectionSection } from "@/data/collections";

export function CollectionParagraphText({ paragraph }: { paragraph: CollectionParagraph }) {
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

export function CollectionSections({ sections }: { sections: readonly CollectionSection[] }) {
  if (sections.length === 0) return null;
  return (
    <VStack gap={6}>
      {sections.map((section, index) => (
        <VStack key={section.heading ?? index} as="section" gap={3}>
          {section.heading ? (
            <Heading level={2} textWrap="balance">
              {section.heading}
            </Heading>
          ) : null}
          {section.paragraphs.map((paragraph, paragraphIndex) => (
            <CollectionParagraphText key={paragraphIndex} paragraph={paragraph} />
          ))}
        </VStack>
      ))}
    </VStack>
  );
}
