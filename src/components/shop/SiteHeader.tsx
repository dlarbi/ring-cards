"use client";

import { useEffect, useRef } from "react";
import { HStack } from "@astryxdesign/core/Layout";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { Icon } from "@astryxdesign/core/Icon";
import { Link } from "@astryxdesign/core/Link";
import { ShoppingBagIcon } from "@heroicons/react/24/outline";
import { useShop } from "./ShopProvider";
import styles from "./shop.module.css";

const HEADER_HEIGHT = 64;

export function SiteHeader() {
  const { isReady, itemCount, setBagOpen } = useShop();
  const bagRef = useRef<HTMLElement>(null);
  const lastCount = useRef<number | null>(null);

  useEffect(() => {
    if (!isReady) return;
    const bag = bagRef.current;
    if (bag && lastCount.current !== null && itemCount > lastCount.current) {
      bag.classList.remove(styles.bump);
      void bag.offsetWidth;
      bag.classList.add(styles.bump);
    }
    lastCount.current = itemCount;
  }, [isReady, itemCount]);

  return (
    <HStack as="header" justify="center" className={styles.header}>
      <HStack
        justify="between"
        vAlign="center"
        width="100%"
        maxWidth={1200}
        height={HEADER_HEIGHT}
        paddingInline={4}>
        <Link href="/" label="Ring Cards, home" color="inherit" className={styles.brandMark}>
          Ring Cards
        </Link>
        <HStack ref={bagRef}>
          <Button
            label="Bag"
            variant="secondary"
            icon={<Icon icon={ShoppingBagIcon} />}
            endContent={itemCount > 0 ? <Badge label={String(itemCount)} variant="error" /> : undefined}
            onClick={() => setBagOpen(true)}
          />
        </HStack>
      </HStack>
    </HStack>
  );
}
