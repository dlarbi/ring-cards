import type { Metadata } from "next";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Link } from "@astryxdesign/core/Link";
import { JsonLd } from "@/components/seo/JsonLd";
import { CONTACT_EMAIL } from "@/data/checkout";
import {
  ABOUT_PATH,
  CONTACT_PATH,
  CONTACT_REPLY,
  INSTAGRAM_HANDLE,
  SHOP_LOCATION,
} from "@/data/contact";
import { DELIVERY_MAX_DAYS, RETURNS_PATH, RETURNS_TITLE } from "@/data/policies";
import { POSTERS } from "@/data/posters";
import { SITE_NAME, pageMetadata } from "@/data/site";
import { aboutJsonLd } from "@/lib/structured-data";

const TITLE = "About";

const DESCRIPTION =
  "Ring Cards is a print shop in Ann Arbor, Michigan. New prints of original vintage-inspired Muay Thai artwork, printed to order and shipped to the US and Canada.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  ...pageMetadata({ path: ABOUT_PATH, title: `${TITLE} | ${SITE_NAME}`, description: DESCRIPTION }),
};

export default function AboutPage() {
  return (
    <>
      <JsonLd data={aboutJsonLd()} />
      <HStack as="main" justify="center">
        <VStack width="100%" maxWidth={720} paddingInline={4} paddingBlockStart={8} paddingBlockEnd={10} gap={8}>
          <VStack gap={3}>
            <Heading level={1} textWrap="balance">
              About Ring Cards
            </Heading>
            <Text as="p" display="block" textWrap="pretty">
              Ring Cards is a print shop in {SHOP_LOCATION}. We sell new prints of original vintage-inspired Muay Thai
              artwork.
            </Text>
          </VStack>

          <VStack as="section" gap={3} aria-labelledby="about-sell">
            <Heading level={2} id="about-sell">
              What we sell
            </Heading>
            <Text as="p" display="block" textWrap="pretty">
              {POSTERS.length} covers, each an original design. Prints are new. Sizes run from A4 to 30 × 40 inches,
              framed in black wood or unframed. Unframed prints ship rolled in a tube.
            </Text>
            <Text as="p" display="block" textWrap="pretty">
              Browse the{" "}
              <Link href="/" hasUnderline>
                catalog
              </Link>{" "}
              or see prints on walls in the{" "}
              <Link href="/gallery" hasUnderline>
                gallery
              </Link>
              .
            </Text>
          </VStack>

          <VStack as="section" gap={3} aria-labelledby="about-print">
            <Heading level={2} id="about-print">
              Printed to order
            </Heading>
            <Text as="p" display="block" textWrap="pretty">
              Every order is printed after you buy. A printing partner makes some prints at their shop. Large-format
              prints are made in Ann Arbor on our own high-dpi large-format printing equipment.
            </Text>
            <Text as="p" display="block" textWrap="pretty">
              We ship to the United States and Canada. Orders arrive within {DELIVERY_MAX_DAYS} days of ordering.{" "}
              <Link href={RETURNS_PATH} hasUnderline>
                {RETURNS_TITLE}
              </Link>
            </Text>
          </VStack>

          <VStack as="section" gap={3} aria-labelledby="about-reach">
            <Heading level={2} id="about-reach">
              How to reach us
            </Heading>
            <Text as="p" display="block" textWrap="pretty">
              Use the{" "}
              <Link href={CONTACT_PATH} hasUnderline>
                contact form
              </Link>
              , or write to{" "}
              <Link href={`mailto:${CONTACT_EMAIL}`} hasUnderline>
                {CONTACT_EMAIL}
              </Link>
              . We reply {CONTACT_REPLY}.
            </Text>
            <Text as="p" display="block">
              Instagram: @{INSTAGRAM_HANDLE}
            </Text>
            <Text as="p" display="block" color="secondary">
              {SHOP_LOCATION}
            </Text>
          </VStack>
        </VStack>
      </HStack>
    </>
  );
}
