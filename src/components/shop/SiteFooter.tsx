import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Grid } from "@astryxdesign/core/Grid";
import { Text } from "@astryxdesign/core/Text";
import { Link } from "@astryxdesign/core/Link";
import { Divider } from "@astryxdesign/core/Divider";
import { List, ListItem } from "@astryxdesign/core/List";
import { PAGE_CREDITS, POSTERS } from "@/data/posters";
import { Thai } from "./Thai";
import styles from "./shop.module.css";

const CREDITS = [
  ...POSTERS.map(poster => ({ ...poster.credit, usedFor: poster.title })),
  ...PAGE_CREDITS.map(credit => ({ ...credit, usedFor: "Page imagery" })),
];

export function SiteFooter() {
  return (
    <HStack as="footer" justify="center">
      <VStack width="100%" maxWidth={1200} paddingInline={4} paddingBlockStart={4} paddingBlockEnd={10} gap={8}>
        <Divider />
        <Grid columns={{ minWidth: 280, max: 2 }} gap={8} align="start">
          <VStack gap={2} maxWidth={420}>
            <Text className={styles.brandMark}>Ring Cards</Text>
            <Text color="secondary">
              Muay Thai fight-card prints · <Thai>โปสเตอร์มวยไทย</Thai>
            </Text>
            <Text type="supporting" color="secondary">
              Preview storefront · prices in USD · checkout coming soon
            </Text>
          </VStack>
          <VStack gap={2}>
            <Text type="label" weight="semibold">
              Image credits
            </Text>
            <List density="compact" edge="flush">
              {CREDITS.map(credit => {
                const isExternal = credit.href.startsWith("http");
                return (
                  <ListItem
                    key={`${credit.work}-${credit.usedFor}`}
                    label={
                      isExternal ? (
                        <Link href={credit.href} isExternalLink type="inherit">
                          {credit.work}
                        </Link>
                      ) : (
                        credit.work
                      )
                    }
                    description={`${credit.author} · ${credit.license} · ${credit.usedFor}`}
                  />
                );
              })}
            </List>
          </VStack>
        </Grid>
        <Text type="supporting" color="secondary">
          © 2026 Ring Cards
        </Text>
      </VStack>
    </HStack>
  );
}
