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
            <Text className={styles.brandMark}>Dean Larbi</Text>
            <Text color="secondary">
              Muay Thai fight-card prints · <Thai>โปสเตอร์มวยไทย</Thai>
            </Text>
            <Text type="supporting" color="secondary" textWrap="pretty">
              Preview storefront: prices in US dollars, checkout not yet live. Archive reprints show photographs of
              real stadium cards as samples.
            </Text>
          </VStack>
          <VStack gap={2}>
            <Text type="label" weight="semibold">
              Image credits
            </Text>
            <List density="compact" edge="flush">
              {CREDITS.map(credit => (
                <ListItem
                  key={credit.href}
                  label={
                    <Link href={credit.href} isExternalLink type="inherit">
                      {credit.work}
                    </Link>
                  }
                  description={`${credit.author} · ${credit.license} · ${credit.usedFor}`}
                />
              ))}
            </List>
          </VStack>
        </Grid>
        <Text type="supporting" color="secondary">
          © 2026 Dean Larbi
        </Text>
      </VStack>
    </HStack>
  );
}
