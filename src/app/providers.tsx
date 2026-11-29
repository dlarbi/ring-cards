"use client";

import NextLink from "next/link";
import { Theme } from "@astryxdesign/core/theme";
import { LinkProvider } from "@astryxdesign/core/Link";
import { ShopProvider } from "@/components/shop/ShopProvider";
import { themes, defaultThemeSlug, themeModes } from "../astryx-themes";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <Theme theme={themes[defaultThemeSlug]} mode={themeModes[defaultThemeSlug] ?? "system"}>
      <LinkProvider component={NextLink}>
        <ShopProvider>{children}</ShopProvider>
      </LinkProvider>
    </Theme>
  );
}
