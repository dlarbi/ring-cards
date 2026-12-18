"use client";

import { useState } from "react";
import Image, { type StaticImageData } from "next/image";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { Link } from "@astryxdesign/core/Link";
import { ClickableCard } from "@astryxdesign/core/ClickableCard";
import { Lightbox } from "@astryxdesign/core/Lightbox";
import { ToggleButton, ToggleButtonGroup } from "@astryxdesign/core/ToggleButton";
import { GALLERY_ITEMS } from "@/data/gallery";
import { POSTERS, framedAlt, posterFor, posterPath } from "@/data/posters";
import styles from "./shop.module.css";

type GalleryFilter = "all" | "wall" | "wrap" | "framed";

type GalleryTile = {
  id: string;
  kind: Exclude<GalleryFilter, "all">;
  src: string | StaticImageData;
  width: number;
  height: number;
  alt: string;
  caption: string;
  label: string;
  href: string;
  badge: string;
};

function mediaSrc(src: string | StaticImageData): string {
  return typeof src === "string" ? src : src.src;
}

function buildTiles(): GalleryTile[] {
  const room: GalleryTile[] = GALLERY_ITEMS.flatMap(item => {
    const poster = posterFor(item.posterId);
    if (!poster) return [];
    return [
      {
        id: item.id,
        kind: item.shot,
        src: item.imagePath,
        width: item.width,
        height: item.height,
        alt: item.alt,
        caption: item.caption,
        label: poster.title,
        href: posterPath(poster),
        badge: item.shot === "wall" ? "On the wall" : "Packaging",
      },
    ];
  });

  const framed: GalleryTile[] = POSTERS.map(poster => ({
    id: `framed-${poster.id}`,
    kind: "framed" as const,
    src: poster.framedImage,
    width: poster.framedImage.width,
    height: poster.framedImage.height,
    alt: framedAlt(poster),
    caption: `${poster.title} in a black wood frame`,
    label: poster.title,
    href: posterPath(poster),
    badge: "Framed print",
  }));

  // Weave room shots through the framed covers so the wall reads as one gallery, not two blogs.
  const out: GalleryTile[] = [];
  let framedIndex = 0;
  for (const shot of room) {
    out.push(shot);
    for (let n = 0; n < 3 && framedIndex < framed.length; n += 1, framedIndex += 1) {
      out.push(framed[framedIndex]);
    }
  }
  while (framedIndex < framed.length) {
    out.push(framed[framedIndex]);
    framedIndex += 1;
  }
  return out;
}

const ALL_TILES = buildTiles();

export function GalleryWall() {
  const [filter, setFilter] = useState<GalleryFilter>("all");
  const [isLightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  const tiles = filter === "all" ? ALL_TILES : ALL_TILES.filter(tile => tile.kind === filter);

  return (
    <VStack gap={5} width="100%">
      <ToggleButtonGroup
        label="Gallery filters"
        value={filter}
        onChange={value => {
          if (!value) return;
          setFilter(value as GalleryFilter);
          setLightboxIndex(0);
        }}>
        <ToggleButton value="all" label="All" />
        <ToggleButton value="wall" label="On the wall" />
        <ToggleButton value="wrap" label="Packaging" />
        <ToggleButton value="framed" label="Framed prints" />
      </ToggleButtonGroup>

      <VStack as="section" aria-label="Print gallery" gap={0} width="100%" className={styles.galleryMasonry}>
        {tiles.map((tile, index) => (
          <VStack key={tile.id} as="figure" gap={2} className={styles.galleryCell}>
            <ClickableCard
              label={`Zoom ${tile.alt}`}
              padding={0}
              variant="transparent"
              onClick={() => {
                setLightboxIndex(index);
                setLightboxOpen(true);
              }}
              className={styles.productFrame}>
              <Image
                src={tile.src}
                alt={tile.alt}
                width={tile.width}
                height={tile.height}
                sizes="(min-width: 1100px) 33vw, (min-width: 700px) 45vw, 92vw"
                className={styles.galleryShot}
                {...(typeof tile.src === "object" ? { placeholder: "blur" as const } : {})}
              />
            </ClickableCard>
            <HStack justify="between" vAlign="end" gap={2} wrap="wrap">
              <Link href={tile.href} hasUnderline type="supporting">
                {tile.label}
              </Link>
              <Text type="supporting" color="secondary">
                {tile.badge}
              </Text>
            </HStack>
          </VStack>
        ))}
      </VStack>

      {/* Mount only while open: closed Lightbox still decodes full-size neighbor <img>s. */}
      {isLightboxOpen ? (
        <Lightbox
          isOpen={isLightboxOpen}
          onOpenChange={setLightboxOpen}
          hasZoom
          media={tiles.map(tile => ({
            src: mediaSrc(tile.src),
            alt: tile.alt,
            caption: tile.caption,
          }))}
          index={lightboxIndex}
          onIndexChange={setLightboxIndex}
        />
      ) : null}
    </VStack>
  );
}
