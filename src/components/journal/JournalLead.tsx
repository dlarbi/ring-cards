import Image from "next/image";
import { VStack } from "@astryxdesign/core/Layout";
import { Card } from "@astryxdesign/core/Card";
import type { JournalLead } from "@/data/journal";
import { GALLERY_ITEMS } from "@/data/gallery";
import { posterFor } from "@/data/posters";

export function JournalLeadMedia({ lead }: { lead: JournalLead }) {
  if (lead.kind === "poster") {
    const poster = posterFor(lead.posterId);
    if (!poster) return null;
    return (
      <Card padding={3}>
        <Image
          src={poster.image}
          alt={poster.alt}
          placeholder="blur"
          sizes="(min-width: 720px) 640px, 100vw"
          style={{ width: "100%", height: "auto", objectFit: "contain" }}
        />
      </Card>
    );
  }

  const item = GALLERY_ITEMS.find(entry => entry.id === lead.galleryId);
  if (!item) return null;

  return (
    <Card padding={3}>
      <VStack>
        <Image
          src={item.imagePath}
          alt={item.alt}
          width={item.width}
          height={item.height}
          sizes="(min-width: 720px) 640px, 100vw"
          style={{ width: "100%", height: "auto", objectFit: "contain" }}
        />
      </VStack>
    </Card>
  );
}