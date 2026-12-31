import Image from "next/image";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Link } from "@astryxdesign/core/Link";
import { AspectRatio } from "@astryxdesign/core/AspectRatio";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { landerFor } from "@/data/landers";
import { formatPrice } from "@/data/posters";
import { PRODUCTS_PATH } from "@/data/products";
import { wallMountPhoto } from "@/data/wall-mount-media";
import styles from "./shop.module.css";

const WALL_MOUNT_LANDER_SLUG = "13x19-classic-wall-mount" as const;

/** Slim homepage ad above the poster cards: wall-mount still → `/products`. */
export function HomepageProductsPromo() {
  const photo = wallMountPhoto("wall-hang");
  const ratio = photo.image.width / photo.image.height;
  const wallMount = landerFor(WALL_MOUNT_LANDER_SLUG)!;
  const priceLabel = formatPrice(wallMount.targetPrice);

  return (
    <HStack
      as="aside"
      aria-labelledby="products-promo-title"
      gap={4}
      vAlign="center"
      wrap="wrap"
      className={styles.productsPromo}
    >
      <Card padding={0} variant="transparent" className={styles.productsPromoFrame}>
        <AspectRatio ratio={ratio} fit="contain">
          <Image
            src={photo.image}
            alt={photo.alt}
            fill
            placeholder="blur"
            sizes="120px"
            className={styles.productsPromoImage}
          />
          <Link href={PRODUCTS_PATH} color="inherit" display="block" className={styles.stretchedLink}>
            <VisuallyHidden>
              Wall mounted Classic offer, {priceLabel}. Browse products
            </VisuallyHidden>
          </Link>
        </AspectRatio>
      </Card>
      <VStack gap={3} className={styles.productsPromoCopy}>
        <VStack gap={1}>
          <Text type="label" weight="semibold" className={styles.kicker}>
            <Text as="span" type="inherit" className={styles.tracked}>
              Offer prints
            </Text>
          </Text>
          <Heading level={3} id="products-promo-title" textWrap="balance">
            Wall mounted Classic
          </Heading>
          <Text weight="bold" hasTabularNumbers>
            {priceLabel}
          </Text>
          <Text type="supporting" color="secondary" textWrap="pretty">
            Print plus wooden magnetic bars, ready to hang. See all four offers.
          </Text>
        </VStack>
        <Button label="Browse products" variant="secondary" href={PRODUCTS_PATH} />
      </VStack>
    </HStack>
  );
}
