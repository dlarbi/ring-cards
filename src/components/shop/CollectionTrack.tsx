"use client";

import { useEffect } from "react";
import {
  collectionItemPrice,
  collectionPosters,
  type Collection,
} from "@/data/collections";
import { trackViewItemList } from "@/lib/analytics";

export function CollectionTrack({ collection }: { collection: Collection }) {
  useEffect(() => {
    const posters = collectionPosters(collection);
    trackViewItemList({
      listId: collection.slug,
      listName: collection.h1,
      items: posters.map(poster => ({
        posterId: poster.id,
        name: poster.title,
        price: collectionItemPrice(poster, collection),
      })),
    });
  }, [collection]);
  return null;
}
