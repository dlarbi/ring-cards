"use client";

import Image from "next/image";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Icon } from "@astryxdesign/core/Icon";
import { List, ListItem } from "@astryxdesign/core/List";
import { PrinterIcon, ShieldCheckIcon, Square2StackIcon } from "@heroicons/react/24/solid";
import framedShot from "../../../public/marketing/in-the-box-framed.jpg";
import tubeShot from "../../../public/marketing/in-the-box-tube.jpg";
import detailShot from "../../../public/marketing/in-the-box-detail.jpg";
import { Thai } from "./Thai";
import styles from "./shop.module.css";

const FEATURES = [
  { id: "frame", label: "Black wood frame", icon: Square2StackIcon },
  { id: "glass", label: "Plexiglass cover", icon: ShieldCheckIcon },
  { id: "print", label: "Printed to order", icon: PrinterIcon },
] as const;

type InTheBoxProps = {
  /** Homepage band vs PDP packaging — same composition, different section id. */
  variant?: "band" | "packaging";
};

/** Product exposition: framed black-wood vs unframed tube, composed in UI. */
export function InTheBox({ variant = "band" }: InTheBoxProps) {
  const headingId = variant === "packaging" ? "in-the-box-packaging-title" : "in-the-box-title";
  const sectionId = variant === "packaging" ? "packaging" : "in-the-box";

  return (
    <HStack as="section" id={sectionId} aria-labelledby={headingId} justify="center" className={styles.inTheBox}>
      <VStack width="100%" maxWidth={1200} paddingInline={4} paddingBlock={10} gap={8} className={styles.inTheBoxInner}>
        <Grid columns={{ minWidth: 280, max: 2 }} columnGap={10} rowGap={8} align="center">
          <VStack gap={6} className={styles.boxCopy}>
            <VStack gap={3}>
              <Text type="label" weight="semibold" className={styles.kicker}>
                <Thai>บรรจุภัณฑ์</Thai> ·{" "}
                <Text as="span" type="inherit" className={styles.tracked}>
                  Packaging
                </Text>
              </Text>
              <Heading level={2} id={headingId} className={styles.boxWordmark}>
                <Text as="span" type="inherit" className={styles.boxSlab}>
                  In the box
                </Text>
              </Heading>
              <Text type="large" weight="semibold" textWrap="pretty" className={styles.boxLead}>
                Black wood and plexiglass, ready to hang — or rolled in a tube. Printed to order either way.
              </Text>
            </VStack>

            <List hasDividers edge="flush" density="compact" className={styles.boxFeatures}>
              {FEATURES.map(feature => (
                <ListItem
                  key={feature.id}
                  itemKey={feature.id}
                  align="center"
                  startContent={
                    <HStack justify="center" vAlign="center" className={styles.boxFeatureMark} aria-hidden>
                      <Icon icon={feature.icon} size="sm" color="inherit" />
                    </HStack>
                  }
                  label={
                    <Text weight="bold" className={styles.tracked}>
                      {feature.label}
                    </Text>
                  }
                />
              ))}
            </List>

            <Text as="span" weight="bold" className={styles.boxStamp}>
              Framed or unframed
            </Text>
          </VStack>

          <VStack gap={4} className={styles.boxStage}>
            <VStack className={styles.boxFrameWrap}>
              <Image
                src={framedShot}
                alt="Framed Ring Cards print in a black wood frame with plexiglass cover"
                sizes="(min-width: 900px) 420px, 80vw"
                quality={90}
                placeholder="blur"
                className={styles.boxFrameShot}
              />
              <VStack className={styles.boxDetail}>
                <Image
                  src={detailShot}
                  alt=""
                  sizes="96px"
                  quality={90}
                  placeholder="blur"
                  className={styles.boxDetailShot}
                />
              </VStack>
            </VStack>

            <HStack gap={4} vAlign="end" wrap="wrap" className={styles.boxTubeRow}>
              <VStack className={styles.boxTubeWrap}>
                <Image
                  src={tubeShot}
                  alt="Unframed print rolled in a cardboard mailing tube with black end cap"
                  sizes="(min-width: 900px) 320px, 70vw"
                  quality={90}
                  placeholder="blur"
                  className={styles.boxTubeShot}
                />
              </VStack>
              <VStack gap={1} maxWidth={160} className={styles.boxTubeCaption}>
                <Text type="label" weight="bold" className={styles.tracked}>
                  Or rolled
                </Text>
                <Text type="supporting" color="secondary" textWrap="pretty">
                  Unframed prints ship in a tube, tissue-wrapped.
                </Text>
              </VStack>
            </HStack>
          </VStack>
        </Grid>
      </VStack>
    </HStack>
  );
}
