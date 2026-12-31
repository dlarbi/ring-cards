"use client";

import { useEffect, useState } from "react";
import Image, { type StaticImageData } from "next/image";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { ClickableCard } from "@astryxdesign/core/ClickableCard";
import { AspectRatio } from "@astryxdesign/core/AspectRatio";
import { Lightbox } from "@astryxdesign/core/Lightbox";
import { ToggleButton, ToggleButtonGroup } from "@astryxdesign/core/ToggleButton";
import { ArrowsPointingOutIcon } from "@heroicons/react/20/solid";
import { galleryItemsForPoster, galleryThumbLabel } from "@/data/gallery";
import { framedAlt, type FrameId, type Poster } from "@/data/posters";
import styles from "./shop.module.css";

/** Hero shot for the selected frame: framed photo when framed, flat cover when unframed. */
function shotKeyForFrame(frameId: FrameId): "framed" | "cover" {
  return frameId === "framed" ? "framed" : "cover";
}

type ProductShot = {
  key: string;
  image: StaticImageData | string;
  width: number;
  height: number;
  alt: string;
  thumbLabel: string;
  zoomLabel: string;
  caption: string;
  hasBlur: boolean;
};

function mediaSrc(image: StaticImageData | string): string {
  return typeof image === "string" ? image : image.src;
}

/** Build the full selectable set: framed lead, flat cover, then any wall/mailer stills for this poster. */
function shotsForPoster(poster: Poster): ProductShot[] {
  const catalog: ProductShot[] = [
    {
      key: "framed",
      image: poster.framedImage,
      width: poster.framedImage.width,
      height: poster.framedImage.height,
      alt: framedAlt(poster),
      thumbLabel: "Framed photo",
      zoomLabel: `Zoom into ${poster.title} in a black wood frame`,
      caption: `${poster.title} in a black wood frame`,
      hasBlur: true,
    },
    {
      key: "cover",
      image: poster.image,
      width: poster.image.width,
      height: poster.image.height,
      alt: poster.alt,
      thumbLabel: "Print on its own",
      zoomLabel: `Zoom into ${poster.title}`,
      caption: `${poster.title} · ${poster.place}, ${poster.date}`,
      hasBlur: true,
    },
  ];

  const gallery = galleryItemsForPoster(poster.id).map(
    (item): ProductShot => ({
      key: item.id,
      image: item.imagePath,
      width: item.width,
      height: item.height,
      alt: item.alt,
      thumbLabel: galleryThumbLabel(item.shot),
      zoomLabel: `Zoom into ${item.alt}`,
      caption: item.caption,
      hasBlur: false,
    }),
  );

  return [...catalog, ...gallery];
}

/**
 * One photo at a time from the product's full image set.
 * Default (and frame-chip) selection matches the advertised frame: framed shot for framed,
 * cover for unframed. No “frame shown / your pick is unframed” caption.
 * The stage keeps the framed photo's shape, so the thumbnails stay put when the photo changes;
 * other shots are fitted inside it whole, never cropped or stretched.
 */
export function ProductGallery({ poster, frameId }: { poster: Poster; frameId: FrameId }) {
  const shots = shotsForPoster(poster);
  const [shotKey, setShotKey] = useState<string>(() => shotKeyForFrame(frameId));
  const [isLightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    setShotKey(shotKeyForFrame(frameId));
  }, [frameId]);

  const shotIndex = Math.max(
    0,
    shots.findIndex(shot => shot.key === shotKey),
  );
  const shot = shots[shotIndex] ?? shots[0];
  const leadKey = shotKeyForFrame(frameId);

  if (!shot) return null;

  return (
    <VStack gap={3}>
      <ClickableCard
        label={shot.zoomLabel}
        padding={0}
        variant="transparent"
        onClick={() => setLightboxOpen(true)}
        className={styles.productFrame}>
        <AspectRatio ratio={poster.framedImage.width / poster.framedImage.height} fit="contain">
          <Image
            key={shot.key}
            src={shot.image}
            alt={shot.alt}
            fill
            placeholder={shot.hasBlur ? "blur" : "empty"}
            quality={90}
            loading="eager"
            fetchPriority={shot.key === leadKey ? "high" : "auto"}
            sizes="(min-width: 1080px) 560px, (min-width: 700px) 50vw, 100vw"
            className={styles.productShot}
          />
        </AspectRatio>
      </ClickableCard>

      <HStack justify="between" vAlign="center" gap={3} wrap="wrap">
        {/* Pressing the photo already showing would clear the choice; one photo always stays up. */}
        <ToggleButtonGroup
          label="Product photos"
          value={shotKey}
          onChange={value => {
            if (value) setShotKey(value);
          }}>
          {shots.map(thumb => (
            <ToggleButton key={thumb.key} value={thumb.key} label={thumb.thumbLabel} className={styles.galleryThumb}>
              <Image
                src={thumb.image}
                alt=""
                width={thumb.width}
                height={thumb.height}
                sizes="96px"
                className={styles.galleryThumbImage}
              />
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

      {/* Mount only while open: Astryx Lightbox keeps full-res <img>s in a closed dialog. */}
      {isLightboxOpen ? (
        <Lightbox
          isOpen={isLightboxOpen}
          onOpenChange={setLightboxOpen}
          hasZoom
          media={shots.map(item => ({ src: mediaSrc(item.image), alt: item.alt, caption: item.caption }))}
          index={shotIndex}
          onIndexChange={index => setShotKey(shots[index]?.key ?? "framed")}
        />
      ) : null}
    </VStack>
  );
}
