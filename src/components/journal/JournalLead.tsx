import Image from "next/image";
import { HStack } from "@astryxdesign/core/Layout";
import { Card } from "@astryxdesign/core/Card";
import type { JournalLead } from "@/data/journal";
import { GALLERY_ITEMS } from "@/data/gallery";
import { posterFor } from "@/data/posters";
import styles from "@/components/shop/shop.module.css";

const SIZES = "(min-width: 720px) 360px, 70vw";

/** The photo under an article's title, at its own proportions and capped in height so the text starts on the first screen. */
export function JournalLeadMedia({ lead }: { lead: JournalLead }) {
  const poster = lead.kind === "poster" ? posterFor(lead.posterId) : undefined;
  const photo = lead.kind === "gallery" ? GALLERY_ITEMS.find(entry => entry.id === lead.galleryId) : undefined;
  if (!poster && !photo) return null;

  return (
    <HStack>
      <Card padding={2} width="fit-content">
        {poster ? (
          <Image
            src={poster.image}
            alt={poster.alt}
            placeholder="blur"
            loading="eager"
            sizes={SIZES}
            className={styles.journalLead}
          />
        ) : photo ? (
          <Image
            src={photo.imagePath}
            alt={photo.alt}
            width={photo.width}
            height={photo.height}
            loading="eager"
            sizes={SIZES}
            className={styles.journalLead}
          />
        ) : null}
      </Card>
    </HStack>
  );
}
