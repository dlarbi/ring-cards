"use client";

import { useEffect } from "react";
import type { Collection } from "@/data/collections";
import { collectionItemPrice, collectionPosters } from "@/data/collections";
import { trackViewItemList } from "@/lib/analytics";

export function CollectionTrack({ collection }: { collection: Collection }) {
  useEffect(() => {
    trackViewItemList({
      listId: collection.slug,
      listName: collection.h1,
      items: collectionPosters.map(poster => ({
        posterId: poster.id,
        name: poster.title,
        price: collectionItemPrice(poster, collection),
      })),
    });
  }, [collection]);
  return null;
}