import { HStack, VStack } from "@astryxdesign/core/Layout";
import { COLLECTIONS } from "@/data/collections";
import { GALLERY_PATH } from "@/data/gallery";
import { JOURNAL_PATH } from "@/data/journal";
import { PRODUCTS_PATH } from "@/data/products";
import { Text } from "@astryxdesign/core/Text";
import { Link } from "@astryxdesign/core/Link";
import { Divider } from "@astryxdesign/core/Divider";
import { CONTACT_EMAIL } from "@/data/checkout";
import { ABOUT_PATH, CONTACT_PATH, INSTAGRAM_HANDLE, SHOP_LOCATION } from "@/data/contact";
import { DELIVERY_MAX_DAYS, RETURNS_PATH, RETURNS_TITLE } from "@/data/policies";
import { Thai } from "./Thai";
import styles from "./shop.module.css";

export function SiteFooter() {
  return (
    <HStack as="footer" justify="center">
      <VStack width="100%" maxWidth={1200} paddingInline={4} paddingBlockStart={4} paddingBlockEnd={10} gap={8}>
        <Divider />
        <VStack gap={2} maxWidth={560}>
          <Text type="label" weight="semibold">
            Shop
          </Text>
          <HStack gap={3} wrap="wrap">
            <Link href="/" hasUnderline color="secondary" type="supporting">
              Home
            </Link>
            <Link href={PRODUCTS_PATH} hasUnderline color="secondary" type="supporting">
              Products
            </Link>
            {COLLECTIONS.filter(collection => collection.inFooter !== false).map(collection => (
              <Link
                key={collection.slug}
                href={`/collections/${collection.slug}`}
                hasUnderline
                color="secondary"
                type="supporting">
                {collection.title}
              </Link>
            ))}
            <Link href={JOURNAL_PATH} hasUnderline color="secondary" type="supporting">
              Journal
            </Link>
            <Link href={GALLERY_PATH} hasUnderline color="secondary" type="supporting">
              Gallery
            </Link>
            <Link href={ABOUT_PATH} hasUnderline color="secondary" type="supporting">
              About
            </Link>
            <Link href={CONTACT_PATH} hasUnderline color="secondary" type="supporting">
              Contact
            </Link>
          </HStack>
        </VStack>
        <VStack gap={2} maxWidth={420}>
          <Text className={styles.brandMark}>Ring Cards</Text>
          <Text color="secondary">
            Original Muay Thai fight-card artwork · <Thai>โปสเตอร์มวยไทย</Thai>
          </Text>
          <Text type="supporting" color="secondary">
            {SHOP_LOCATION}
          </Text>

          <Text type="supporting" color="secondary">
            Printed to order and shipped rolled · prices in USD · Apple Pay
          </Text>
          <Text type="supporting" color="secondary">
            Shipping: United States and Canada only. Orders arrive within {DELIVERY_MAX_DAYS} days of ordering.
          </Text>
          <Text type="supporting" color="secondary">
            <Link href={RETURNS_PATH} hasUnderline color="secondary" type="supporting">
              {RETURNS_TITLE}
            </Link>
          </Text>
          <Text type="supporting" color="secondary">
            Contact:{" "}
            <Link href={`mailto:${CONTACT_EMAIL}`} hasUnderline color="secondary" type="supporting">
              {CONTACT_EMAIL}
            </Link>
            {" · "}
            <Link href={CONTACT_PATH} hasUnderline color="secondary" type="supporting">
              Contact form
            </Link>
          </Text>
          <Text type="supporting" color="secondary">
            Instagram: @{INSTAGRAM_HANDLE}
          </Text>
        </VStack>
        <Text type="supporting" color="secondary">
          © 2026 Ring Cards
        </Text>
      </VStack>
    </HStack>
  );
}
