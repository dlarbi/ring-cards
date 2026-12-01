import type { Metadata, Viewport } from "next";
import "@fontsource/kanit/900.css";
import "@fontsource/kanit/800-italic.css";
import "@fontsource/kanit/900-italic.css";
import { VStack } from "@astryxdesign/core/Layout";
import { GaScripts } from "@/components/analytics/GaScripts";
import { BagSheet } from "@/components/shop/BagSheet";
import { SiteFooter } from "@/components/shop/SiteFooter";
import { SiteHeader } from "@/components/shop/SiteHeader";
import { SizeSheet } from "@/components/shop/SizeSheet";
import styles from "@/components/shop/shop.module.css";
import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Ring Cards — Muay Thai fight-card prints",
    template: "%s · Ring Cards",
  },
  description: "Original vintage-inspired Muay Thai magazine-cover prints. A4 to A1.",
};


export const viewport: Viewport = {
  themeColor: "#ffd400",
  colorScheme: "light",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-theme="light">
      <body>
        <Providers>
          <VStack minHeight="100svh" className={styles.page}>
            <SiteHeader />
            {children}
            <SiteFooter />
          </VStack>
          <SizeSheet />
          <BagSheet />
        </Providers>
        <GaScripts />
      </body>
    </html>
  );
}
