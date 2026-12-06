import type { Metadata } from "next";
import Image from "next/image";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Link } from "@astryxdesign/core/Link";
import { GiveawayEntry } from "@/components/shop/GiveawayEntry";
import { Thai } from "@/components/shop/Thai";
import styles from "@/components/shop/shop.module.css";
import { CONTACT_EMAIL } from "@/data/checkout";
import {
  GIVEAWAY_DESCRIPTION,
  GIVEAWAY_PATH,
  GIVEAWAY_PRIZE_IMAGE,
  GIVEAWAY_TITLE,
} from "@/data/giveaway";
import { SITE_NAME, pageMetadata } from "@/data/site";
import prizeShot from "../../../public/marketing/giveaway-prize-framed.jpg";

export const metadata: Metadata = {
  title: GIVEAWAY_TITLE,
  description: GIVEAWAY_DESCRIPTION,
  ...pageMetadata({
    path: GIVEAWAY_PATH,
    title: `${GIVEAWAY_TITLE} | ${SITE_NAME}`,
    description: GIVEAWAY_DESCRIPTION,
    image: GIVEAWAY_PRIZE_IMAGE,
  }),
};

export default function GiveawayPage() {
  return (
    <VStack as="main">
      <HStack as="section" id="giveaway" aria-labelledby="giveaway-title" justify="center" className={styles.giveaway}>
        <VStack width="100%" maxWidth={1200} paddingInline={4} paddingBlockStart={6} paddingBlockEnd={10} gap={8}>
          <Grid columns={{ minWidth: 300, max: 2 }} columnGap={10} rowGap={8} align="center">
            {/* Prize first in the DOM so phones see the framed print before the form (homepage wall pattern). */}
            <VStack className={styles.giveawayStage}>
              <Image
                src={prizeShot}
                alt={GIVEAWAY_PRIZE_IMAGE.alt}
                sizes="(min-width: 900px) min(42vw, 520px), 90vw"
                quality={90}
                priority
                placeholder="blur"
                className={styles.giveawayPrize}
              />
            </VStack>

            <VStack gap={5} className={styles.giveawayCopy}>
              <Text as="div" type="label" weight="semibold" className={`${styles.kicker} ${styles.fadeUp}`}>
                <Thai>แจกของรางวัล</Thai> ·{" "}
                <Text as="span" type="inherit" className={styles.tracked}>
                  Giveaway
                </Text>
              </Text>

              <Text as="p" type="inherit" display="block" className={styles.wordmark}>
                <Text as="span" type="inherit" className={styles.wordLine}>
                  Ring
                </Text>
                <Text as="span" type="inherit" className={`${styles.wordLine} ${styles.wordAccent}`}>
                  Cards
                </Text>
              </Text>

              <VStack gap={4} maxWidth={440} className={styles.fadeUp}>
                <Heading level={1} id="giveaway-title" textWrap="balance">
                  Win this framed 13 × 19″ print
                </Heading>
                <Text type="large" weight="semibold" textWrap="pretty">
                  Original vintage-inspired Muay Thai artwork in a black wood frame. $79 value. Free if you win.
                  Enter with your email.
                </Text>
                <GiveawayEntry />
              </VStack>
            </VStack>
          </Grid>
        </VStack>
      </HStack>

      <HStack as="section" aria-labelledby="giveaway-rules" justify="center">
        <VStack width="100%" maxWidth={1200} paddingInline={4} paddingBlockStart={8} paddingBlockEnd={10} gap={4}>
          <VStack maxWidth={560} gap={4}>
            <Heading level={2} id="giveaway-rules">
              How it works
            </Heading>
            <Text as="p" display="block" textWrap="pretty">
              One email entry. Open to residents of the United States and Canada. The prize is one 13 × 19″ framed
              print of original vintage-inspired Ring Cards artwork. We contact the winner by email. Shipping stays
              within the United States and Canada.
            </Text>
            <Text as="p" display="block" color="secondary" textWrap="pretty">
              Questions:{" "}
              <Link href={`mailto:${CONTACT_EMAIL}`} hasUnderline>
                {CONTACT_EMAIL}
              </Link>
              . Browse the full shop on the{" "}
              <Link href="/" hasUnderline>
                homepage
              </Link>
              .
            </Text>
          </VStack>
        </VStack>
      </HStack>
    </VStack>
  );
}
