import type { Metadata } from "next";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Link } from "@astryxdesign/core/Link";
import { Button } from "@astryxdesign/core/Button";
import { List, ListItem } from "@astryxdesign/core/List";
import { JsonLd } from "@/components/seo/JsonLd";
import { CONTACT_EMAIL, MAX_QUANTITY } from "@/data/checkout";
import { SIZES, formatPrice, priceFor, DEFAULT_FINISH } from "@/data/posters";
import { SITE_NAME, pageMetadata } from "@/data/site";
import { GYM_OWNERS_PATH, gymOwnersJsonLd } from "@/lib/structured-data";

const TITLE = "Gym Owners";

const DESCRIPTION =
  "Large-format vintage-inspired Muay Thai posters for boxing and martial arts gyms: A1 and 30 × 40″ prints, framed or unframed, from Ring Cards. Email for multi-print orders.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  ...pageMetadata({ path: GYM_OWNERS_PATH, title: `${TITLE} | ${SITE_NAME}`, description: DESCRIPTION }),
};

const a1 = SIZES.find(size => size.id === "a1")!;
const large = SIZES.find(size => size.id === "s30x40")!;

export default function GymOwnersPage() {
  return (
    <>
      <JsonLd data={gymOwnersJsonLd()} />
      <HStack as="main" justify="center">
        <VStack width="100%" maxWidth={720} paddingInline={4} paddingBlockStart={8} paddingBlockEnd={10} gap={8}>
          <VStack gap={3}>
            <Heading level={1} textWrap="balance">
              Muay Thai gym wall art for owners
            </Heading>
            <Text as="p" display="block" textWrap="pretty">
              Ring Cards prints are original vintage-inspired fight-magazine cover artwork. Thirteen designs hang above
              bags, along a corridor, or behind the front desk. Checkout covers standard orders; use the sizes below
              for a single statement wall.
            </Text>
          </VStack>

          <VStack as="section" gap={3} aria-labelledby="gym-formats">
            <Heading level={2} id="gym-formats">
              Large formats
            </Heading>
            <List listStyle="disc" density="compact">
              <ListItem
                label={`${a1.label} (${a1.metric}, ${a1.imperial}): unframed from ${formatPrice(priceFor("a1", DEFAULT_FINISH, "unframed"))}, framed from ${formatPrice(priceFor("a1", DEFAULT_FINISH, "framed"))}`}
              />
              <ListItem
                label={`${large.label} (${large.metric}, ${large.imperial}): unframed from ${formatPrice(priceFor("s30x40", DEFAULT_FINISH, "unframed"))}, framed from ${formatPrice(priceFor("s30x40", DEFAULT_FINISH, "framed"))}`}
              />
            </List>
            <Text color="secondary" textWrap="pretty">
              Every cover is also available in smaller sizes on its product page. Unframed prints ship rolled; framed
              prints arrive in a black wood frame, ready to hang.
            </Text>
          </VStack>

          <VStack as="section" gap={3} aria-labelledby="gym-shop">
            <Heading level={2} id="gym-shop">
              Shop the gym collection
            </Heading>
            <Text textWrap="pretty">
              Browse all thirteen covers sized for gym walls. Tiles open A1 Classic unframed so you can compare finishes
              and framing on each product page. For room shots of framed prints above training corners, see the{" "}
              <Link href="/gallery" hasUnderline>
                gallery
              </Link>
              . For a framed print for a coach or trainer, see{" "}
              <Link href="/collections/muay-thai-gifts-for-coaches" hasUnderline>
                Muay Thai gifts for coaches
              </Link>
              . Home training corners are listed under{" "}
              <Link href="/collections/muay-thai-home-gym-posters" hasUnderline>
                Muay Thai home gym posters
              </Link>
              . Desk and office walls are under{" "}
              <Link href="/collections/muay-thai-office-decor" hasUnderline>
                Muay Thai office decor
              </Link>
              .
            </Text>
            <Button
              label="Muay Thai gym wall art"
              variant="secondary"
              href="/collections/muay-thai-gym-wall-art"
              width="fit"
            />
          </VStack>

          <VStack as="section" gap={3} aria-labelledby="gym-orders">
            <Heading level={2} id="gym-orders">
              Orders above the bag limit
            </Heading>
            <Text textWrap="pretty">
              Checkout accepts up to {MAX_QUANTITY} prints per line item. If you need more for a gym fit-out, email us
              with the poster titles, sizes, finishes, and quantities. We will arrange payment and shipping by email.
            </Text>
            <Text>
              Contact:{" "}
              <Link href={`mailto:${CONTACT_EMAIL}`} hasUnderline>
                {CONTACT_EMAIL}
              </Link>
            </Text>
          </VStack>
        </VStack>
      </HStack>
    </>
  );
}