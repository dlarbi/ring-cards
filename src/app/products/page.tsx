import type { Metadata } from "next";
import Image from "next/image";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Link } from "@astryxdesign/core/Link";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { AspectRatio } from "@astryxdesign/core/AspectRatio";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { JsonLd } from "@/components/seo/JsonLd";
import { Thai } from "@/components/shop/Thai";
import styles from "@/components/shop/shop.module.css";
import { productOfferCards, PRODUCTS_PATH } from "@/data/products";
import { SITE_NAME, pageMetadata } from "@/data/site";
import { productsJsonLd } from "@/lib/structured-data";

const TITLE = "Products";
const DESCRIPTION =
  "Ring Cards offer prints: 13 × 19″ Classic unframed, wall mounted Classic, Premium framed, and the three-print Classic set. Free US standard shipping on these sizes.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  ...pageMetadata({
    path: PRODUCTS_PATH,
    title: `${TITLE} | ${SITE_NAME}`,
    description: DESCRIPTION,
  }),
};

export default function ProductsPage() {
  const cards = productOfferCards();

  return (
    <>
      <JsonLd data={productsJsonLd()} />
      <HStack as="main" justify="center">
        <VStack width="100%" maxWidth={1200} paddingInline={4} paddingBlockStart={6} paddingBlockEnd={10} gap={8}>
          <VStack gap={3} maxWidth={640}>
            <Text type="supporting">
              <Link href="/" hasUnderline type="supporting">
                Home
              </Link>
              {" · "}
              <Text as="span" type="supporting" color="secondary">
                Products
              </Text>
            </Text>
            <Text type="label" weight="semibold" className={styles.kicker}>
              <Thai>สินค้า</Thai> ·{" "}
              <Text as="span" type="inherit" className={styles.tracked}>
                Products
              </Text>
            </Text>
            <Heading level={1} textWrap="balance">
              Offer prints
            </Heading>
            <Text as="p" display="block" type="supporting" textWrap="pretty">
              Four current Ring Cards offers. Pick a cover on each lander. Catalog posters stay on their product pages at the usual print prices.
            </Text>
          </VStack>

          <Grid columns={{ minWidth: 220, max: 4 }} columnGap={4} rowGap={6}>
            {cards.map(card => (
              <Card key={card.slug} padding={0} height="100%" className={styles.tile}>
                <VStack height="100%" justify="between">
                  <AspectRatio
                    ratio={card.image.width / card.image.height}
                    fit="cover"
                    className={styles.coverFrame}
                  >
                    <Image
                      src={card.image}
                      alt={card.imageAlt}
                      fill
                      placeholder="blur"
                      sizes="(min-width: 1080px) 260px, (min-width: 640px) 33vw, 90vw"
                      className={styles.poster}
                    />
                    <Link href={card.href} color="inherit" display="block" className={styles.stretchedLink}>
                      <VisuallyHidden>{card.headline}, view offer</VisuallyHidden>
                    </Link>
                  </AspectRatio>
                  <VStack gap={3} paddingInline={3} paddingBlock={3} height="100%" justify="between">
                    <VStack gap={1}>
                      <Link href={card.href} color="inherit" type="inherit" className={styles.coverLink}>
                        <Heading level={2}>{card.headline}</Heading>
                      </Link>
                      <Text type="supporting" color="secondary" textWrap="pretty">
                        {card.blurb}
                      </Text>
                    </VStack>
                    <VStack gap={2}>
                      <Text weight="bold" hasTabularNumbers>
                        {card.priceLabel}
                      </Text>
                      <Button label="View offer" variant="secondary" width="100%" href={card.href} />
                    </VStack>
                  </VStack>
                </VStack>
              </Card>
            ))}
          </Grid>
        </VStack>
      </HStack>
    </>
  );
}
