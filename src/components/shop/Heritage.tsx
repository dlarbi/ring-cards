import Image from "next/image";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { AspectRatio } from "@astryxdesign/core/AspectRatio";
import ayutthaya from "../../../public/images/ayutthaya-1907.jpg";
import { Thai } from "./Thai";
import styles from "./shop.module.css";

export function Heritage() {
  return (
    <HStack as="section" id="heritage" aria-labelledby="heritage-title" justify="center">
      <VStack width="100%" maxWidth={1200} paddingInline={4} paddingBlock={10}>
        <Grid columns={{ minWidth: 300, max: 2 }} gap={8} align="center">
          <VStack gap={4} maxWidth={520}>
            <Text type="label" weight="semibold" className={styles.kicker}>
              <Thai>ไหว้ครู</Thai> · <Text as="span" type="inherit" className={styles.tracked}>Heritage</Text>
            </Text>
            <Heading level={2} id="heritage-title" textWrap="balance">
              Respect the card
            </Heading>
            <Text color="secondary" textWrap="pretty">
              Before the first bell, a fighter kneels for the wai khru and honours his teachers. Before fight night,
              the town meets the card — pasted on stadium walls, tied to tuk-tuks, shouting in red, gold and black.
            </Text>
            <Text color="secondary" textWrap="pretty">
              These prints keep that craft: heavy Thai lettering, red and blue corners, the names that filled the
              stands. Every one starts from a photograph in the public record, credited at the foot of this page.
            </Text>
          </VStack>
          <VStack as="figure" gap={2}>
            <AspectRatio ratio={ayutthaya.width / ayutthaya.height} fit="cover">
              <Image
                src={ayutthaya}
                alt="Two boxers square off on open ground before the Sanphet Maha Prasat Throne Hall in Ayutthaya, 1907, watched by officials."
                fill
                placeholder="blur"
                sizes="(min-width: 680px) 50vw, 100vw"
              />
            </AspectRatio>
            <figcaption>
              <Text type="supporting" color="secondary">
                A bout before the Sanphet Maha Prasat Throne Hall, Ayutthaya, 1907. Public domain.
              </Text>
            </figcaption>
          </VStack>
        </Grid>
      </VStack>
    </HStack>
  );
}
