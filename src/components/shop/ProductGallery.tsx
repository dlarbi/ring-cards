"use client";

import { useState } from "react";
import Image from "next/image";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { ClickableCard } from "@astryxdesign/core/ClickableCard";
import { AspectRatio } from "@astryxdesign/core/AspectRatio";
import { Lightbox } from "@astryxdesign/core/Lightbox";
import { ToggleButton, ToggleButtonGroup } from "@astryxdesign/core/ToggleButton";
import { ArrowsPointingOutIcon } from "@heroicons/react/20/solid";
import { framedAlt, type Poster } from "@/data/posters";
import styles from "./shop.module.css";

type ShotKey = "framed" | "cover";

/**
 * One photo at a time: the framed photograph first, the flat cover behind its thumbnail.
 * The stage keeps the framed photo's shape, so the thumbnails stay put when the photo changes;
 * a cover is fitted inside it whole, never cropped.
 */
export function ProductGallery({ poster }: { poster: Poster }) {
  const shots = [
    {
      key: "framed" as const,
      image: poster.framedImage,
      alt: framedAlt(poster),
      thumbLabel: "Framed photo",
      zoomLabel: `Zoom into ${poster.title} in a black wood frame`,
      caption: `${poster.title} in a black wood frame`,
    },
    {
      key: "cover" as const,
      image: poster.image,
      alt: poster.alt,
      thumbLabel: "Print on its own",
      zoomLabel: `Zoom into ${poster.title}`,
      caption: `${poster.title} — ${poster.place}, ${poster.date}`,
    },
  ];
  const [shotKey, setShotKey] = useState<ShotKey>("framed");
  const [isLightboxOpen, setLightboxOpen] = useState(false);
  const shotIndex = Math.max(
    0,
    shots.findIndex(shot => shot.key === shotKey),
  );
  const shot = shots[shotIndex];

  return (
    <VStack gap={3}>
      <ClickableCard
        label={shot.zoomLabel}
        padding={0}
        onClick={() => setLightboxOpen(true)}
        className={styles.productFrame}>
        <AspectRatio ratio={poster.framedImage.width / poster.framedImage.height} fit="contain">
          <Image
            key={shot.key}
            src={shot.image}
            alt={shot.alt}
            fill
            placeholder="blur"
            quality={90}
            loading="eager"
            fetchPriority={shot.key === "framed" ? "high" : "auto"}
            sizes="(min-width: 1080px) 560px, (min-width: 700px) 50vw, 100vw"
          />
        </AspectRatio>
      </ClickableCard>

      <HStack justify="between" vAlign="center" gap={3}>
        {/* Pressing the photo already showing would clear the choice; one photo always stays up. */}
        <ToggleButtonGroup
          label="Product photos"
          value={shotKey}
          onChange={value => {
            if (value) setShotKey(value as ShotKey);
          }}>
          {shots.map(thumb => (
            <ToggleButton key={thumb.key} value={thumb.key} label={thumb.thumbLabel} className={styles.galleryThumb}>
              <Image src={thumb.image} alt="" sizes="96px" className={styles.galleryThumbImage} />
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
        <Button
          label="Tap to zoom"
          variant="ghost"
          size="sm"
          icon={<Icon icon={ArrowsPointingOutIcon} />}
          onClick={() => setLightboxOpen(true)}
        />
      </HStack>

      {shot.key === "framed" ? (
        <Text type="supporting" color="secondary">
          Shown in a black wood frame.
        </Text>
      ) : null}

      <Lightbox
        isOpen={isLightboxOpen}
        onOpenChange={setLightboxOpen}
        hasZoom
        media={shots.map(item => ({ src: item.image.src, alt: item.alt, caption: item.caption }))}
        index={shotIndex}
        onIndexChange={index => setShotKey(shots[index]?.key ?? "framed")}
      />
    </VStack>
  );
}
