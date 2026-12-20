import type { Metadata } from "next";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Link } from "@astryxdesign/core/Link";
import { JsonLd } from "@/components/seo/JsonLd";
import { ContactForm } from "@/components/shop/ContactForm";
import { CONTACT_EMAIL } from "@/data/checkout";
import {
  ABOUT_PATH,
  CONTACT_PATH,
  CONTACT_REPLY,
  INSTAGRAM_HANDLE,
  SHOP_LOCATION,
} from "@/data/contact";
import { SITE_NAME, pageMetadata } from "@/data/site";
import { contactJsonLd } from "@/lib/structured-data";

const TITLE = "Contact";

const DESCRIPTION =
  "Contact Ring Cards in Ann Arbor, Michigan. Send a message or write to the shop email. We reply within 1 business day.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  ...pageMetadata({ path: CONTACT_PATH, title: `${TITLE} | ${SITE_NAME}`, description: DESCRIPTION }),
};

export default function ContactPage() {
  return (
    <>
      <JsonLd data={contactJsonLd()} />
      <HStack as="main" justify="center">
        <VStack width="100%" maxWidth={720} paddingInline={4} paddingBlockStart={8} paddingBlockEnd={10} gap={8}>
          <VStack gap={3}>
            <Heading level={1} textWrap="balance">
              Contact Ring Cards
            </Heading>
            <Text as="p" display="block" textWrap="pretty">
              Ring Cards is in {SHOP_LOCATION}. Send a message with the form, or write to the email below. We reply{" "}
              {CONTACT_REPLY}.
            </Text>
          </VStack>

          <VStack as="section" gap={3} aria-labelledby="contact-details">
            <Heading level={2} id="contact-details">
              Shop details
            </Heading>
            <Text as="p" display="block">
              Email:{" "}
              <Link href={`mailto:${CONTACT_EMAIL}`} hasUnderline>
                {CONTACT_EMAIL}
              </Link>
            </Text>
            <Text as="p" display="block">
              Instagram: @{INSTAGRAM_HANDLE}
            </Text>
            <Text as="p" display="block">
              {SHOP_LOCATION}
            </Text>
            <Text as="p" display="block" color="secondary">
              More about the shop is on the{" "}
              <Link href={ABOUT_PATH} hasUnderline>
                About
              </Link>{" "}
              page.
            </Text>
          </VStack>

          <VStack as="section" gap={3} aria-labelledby="contact-form">
            <Heading level={2} id="contact-form">
              Send a message
            </Heading>
            <ContactForm />
          </VStack>
        </VStack>
      </HStack>
    </>
  );
}
