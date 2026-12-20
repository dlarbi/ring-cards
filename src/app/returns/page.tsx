import type { Metadata } from "next";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Link } from "@astryxdesign/core/Link";
import { Divider } from "@astryxdesign/core/Divider";
import { List, ListItem } from "@astryxdesign/core/List";
import { CONTACT_EMAIL } from "@/data/checkout";
import { CONTACT_PATH } from "@/data/contact";
import {
  RETURNS_CLOSING,
  RETURNS_INTRO,
  RETURNS_PATH,
  RETURNS_SECTIONS,
  RETURNS_SIGN_OFF,
  RETURNS_TAGLINE,
  RETURNS_TITLE,
  type ReturnsBlock,
} from "@/data/policies";
import { SITE_NAME, pageMetadata } from "@/data/site";

const DESCRIPTION =
  "Ring Cards returns and refunds: 30-day returns on framed and unframed prints, and a replacement or refund if an order arrives damaged or incorrect.";

export const metadata: Metadata = {
  title: RETURNS_TITLE,
  description: DESCRIPTION,
  ...pageMetadata({ path: RETURNS_PATH, title: `${RETURNS_TITLE} | ${SITE_NAME}`, description: DESCRIPTION }),
};

function Block({ block }: { block: ReturnsBlock }) {
  if (typeof block === "string") {
    return (
      <Text as="p" display="block" textWrap="pretty">
        {block}
      </Text>
    );
  }
  return (
    <List listStyle="disc" density="compact">
      {block.list.map(item => (
        <ListItem key={item} label={item} />
      ))}
    </List>
  );
}

export default function ReturnsPage() {
  return (
    <HStack as="main" justify="center">
      <VStack width="100%" maxWidth={720} paddingInline={4} paddingBlockStart={8} paddingBlockEnd={10} gap={8}>
        <VStack gap={3}>
          <Heading level={1} textWrap="balance">
            {RETURNS_TITLE}
          </Heading>
          <Text type="large" weight="semibold" display="block">
            {RETURNS_TAGLINE}
          </Text>
          <Text as="p" display="block" textWrap="pretty">
            {RETURNS_INTRO}
          </Text>
        </VStack>

        {RETURNS_SECTIONS.map(section => (
          <VStack key={section.id} as="section" gap={3} aria-labelledby={`returns-${section.id}`}>
            <Heading level={2} id={`returns-${section.id}`}>
              {section.heading}
            </Heading>
            {section.blocks.map((block, index) => (
              <Block key={index} block={block} />
            ))}
            {section.id === "start" ? (
              <Text as="p" display="block">
                Contact:{" "}
                <Link href={`mailto:${CONTACT_EMAIL}`} hasUnderline>
                  {CONTACT_EMAIL}
                </Link>
                {" · "}
                <Link href={CONTACT_PATH} hasUnderline>
                  Contact form
                </Link>
              </Text>
            ) : null}
          </VStack>
        ))}

        <Text as="p" display="block" color="secondary" textWrap="pretty">
          {RETURNS_CLOSING}
        </Text>

        <Divider />

        <VStack gap={1}>
          <Text weight="bold" display="block">
            {RETURNS_SIGN_OFF.name}
          </Text>
          <Text color="secondary" display="block">
            {RETURNS_SIGN_OFF.line}
          </Text>
        </VStack>
      </VStack>
    </HStack>
  );
}
