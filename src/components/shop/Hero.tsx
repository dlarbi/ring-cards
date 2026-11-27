"use client";

import { getImageProps } from "next/image";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { MediaTheme } from "@astryxdesign/core/theme";
import { ArrowDownIcon } from "@heroicons/react/20/solid";
import heroPortrait from "../../../public/images/hero-portrait.jpg";
import heroLandscape from "../../../public/images/hero-landscape.jpg";
import { Thai } from "./Thai";
import styles from "./shop.module.css";

const HERO_ALT = "Red and black screenprint of a head kick at Bangla Boxing Stadium, Patong.";

export function Hero() {
  const common = { alt: HERO_ALT, sizes: "100vw" };
  const {
    props: { srcSet: wide },
  } = getImageProps({ ...common, src: heroLandscape });
  const {
    props: { srcSet: tall, ...image },
  } = getImageProps({ ...common, src: heroPortrait, loading: "eager", fetchPriority: "high" });

  return (
    <VStack
      as="section"
      id="top"
      aria-labelledby="hero-title"
      className={styles.hero}
      minHeight="100svh"
      vAlign="end">
      <picture className={styles.heroMedia}>
        <source media="(min-aspect-ratio: 4/5)" srcSet={wide} sizes="100vw" />
        <source srcSet={tall} sizes="100vw" />
        {/* eslint-disable-next-line jsx-a11y/alt-text -- alt arrives through getImageProps */}
        <img {...image} className={styles.heroImage} />
      </picture>
      <MediaTheme mode="dark">
        <HStack justify="center" width="100%">
          <VStack
            gap={5}
            width="100%"
            maxWidth={1200}
            paddingInline={5}
            paddingBlockStart={10}
            paddingBlockEnd={8}>
            <Text type="label" weight="semibold" className={`${styles.kicker} ${styles.fadeUp}`}>
              <Thai>โปสเตอร์มวยไทย</Thai> · <Text as="span" type="inherit" className={styles.tracked}>Fight card prints</Text>
            </Text>
            <Heading level={1} id="hero-title" className={styles.wordmark}>
              <Text as="span" type="inherit" className={styles.wordLine}>
                Dean
              </Text>
              <Text as="span" type="inherit" className={styles.wordLine}>
                Larbi
              </Text>
            </Heading>
            <VStack gap={5} maxWidth={440} className={styles.fadeUp}>
              <Text type="large" textWrap="pretty">
                Classic Thai fight cards — redrawn, restored and printed to order, from A4 to A1.
              </Text>
              <HStack>
                <Button
                  label="Shop the cards"
                  variant="primary"
                  size="lg"
                  href="#cards"
                  endContent={<Icon icon={ArrowDownIcon} color="inherit" />}
                />
              </HStack>
            </VStack>
          </VStack>
        </HStack>
      </MediaTheme>
    </VStack>
  );
}
