import Image from "next/image";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import inTheBox from "../../../public/marketing/ring-cards-in-the-box.jpg";
import { Thai } from "./Thai";
import styles from "./shop.module.css";

const ALT =
  "Ring Cards packaging: a framed fight-card print in a black wood frame with plexiglass cover, beside an unframed print rolled in a cardboard mailing tube. Printed to order, framed or unframed.";

type InTheBoxProps = {
  /** Homepage uses the graphic as its own band; PDP keeps a short packaging lead-in. */
  variant?: "band" | "packaging";
};

/** Full-bleed marketing graphic: framed black-wood option vs unframed tube. */
export function InTheBox({ variant = "band" }: InTheBoxProps) {
  const headingId = variant === "packaging" ? "in-the-box-packaging-title" : "in-the-box-title";

  return (
    <HStack
      as="section"
      id={variant === "packaging" ? "packaging" : "in-the-box"}
      aria-labelledby={headingId}
      justify="center"
      className={styles.inTheBox}>
      <VStack width="100%" gap={variant === "packaging" ? 4 : 0}>
        {variant === "packaging" ? (
          <VStack gap={2} maxWidth={560}>
            <Text type="label" weight="semibold" className={styles.kicker}>
              <Thai>บรรจุภัณฑ์</Thai> ·{" "}
              <Text as="span" type="inherit" className={styles.tracked}>
                In the box
              </Text>
            </Text>
            <Heading level={2} id={headingId} textWrap="balance">
              Framed or unframed
            </Heading>
            <Text color="secondary" textWrap="pretty">
              Black wood frame with plexiglass, or rolled in a tube — printed to order either way.
            </Text>
          </VStack>
        ) : (
          <VisuallyHidden>
            <Heading level={2} id={headingId}>
              In the box — framed or unframed
            </Heading>
          </VisuallyHidden>
        )}
        <VStack width="100%" className={styles.inTheBoxBleed}>
          <Image
            src={inTheBox}
            alt={ALT}
            sizes="100vw"
            quality={90}
            className={styles.inTheBoxImage}
            placeholder="blur"
          />
        </VStack>
      </VStack>
    </HStack>
  );
}
