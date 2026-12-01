"use client";

import { useCallback } from "react";
import { Button } from "@astryxdesign/core/Button";
import { useToast } from "@astryxdesign/core/Toast";
import { trackAddToCart } from "@/lib/analytics";
import { finishFor, frameFor, posterFor, sizeFor } from "@/data/posters";
import { useShop, type BagLine } from "./ShopProvider";

/** Adds a line and confirms it with a toast that opens the bag. */
export function useAddToBag() {
  const { addToBag, setBagOpen } = useShop();
  const showToast = useToast();

  return useCallback(
    (line: BagLine) => {
      addToBag(line);
      trackAddToCart(line);
      const poster = posterFor(line.posterId);
      const size = sizeFor(line.sizeId);
      const finish = finishFor(line.finishId);
      const frame = frameFor(line.frameId);
      const dismiss = showToast({
        body: `${poster?.title ?? "Print"} · ${size.label} · ${finish.label} · ${frame.label}${line.quantity > 1 ? ` × ${line.quantity}` : ""} is in your bag`,
        uniqueID: "bag-add",
        endContent: (
          <Button
            label="View bag"
            variant="ghost"
            size="sm"
            onClick={() => {
              dismiss();
              setBagOpen(true);
            }}
          />
        ),
      });
    },
    [addToBag, setBagOpen, showToast],
  );
}
