import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { Divider } from "@astryxdesign/core/Divider";
import { Thai } from "./Thai";
import styles from "./shop.module.css";

export function SiteFooter() {
  return (
    <HStack as="footer" justify="center">
      <VStack width="100%" maxWidth={1200} paddingInline={4} paddingBlockStart={4} paddingBlockEnd={10} gap={8}>
        <Divider />
        <VStack gap={2} maxWidth={420}>
          <Text className={styles.brandMark}>Ring Cards</Text>
          <Text color="secondary">
            Muay Thai fight-card prints · <Thai>โปสเตอร์มวยไทย</Thai>
          </Text>
          <Text type="supporting" color="secondary">
            Preview storefront · prices in USD · Apple Pay checkout is simulated
          </Text>
        </VStack>
        <Text type="supporting" color="secondary">
          © 2026 Ring Cards
        </Text>
      </VStack>
    </HStack>
  );
}
