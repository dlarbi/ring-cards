import type { Metadata, Viewport } from "next";
import "@fontsource/kanit/900.css";
import "@fontsource/kanit/800-italic.css";
import "@fontsource/kanit/900-italic.css";
import { VStack } from "@astryxdesign/core/Layout";
import { ClarityScripts } from "@/components/analytics/ClarityScripts";
import { GaScripts } from "@/components/analytics/GaScripts";
import { JsonLd } from "@/components/seo/JsonLd";
import { AbandonSurvey } from "@/components/shop/AbandonSurvey";
import { BagSheet } from "@/components/shop/BagSheet";
import { GiveawayPromoBanner } from "@/components/shop/GiveawayPromoBanner";
import { SessionOfferPromo } from "@/components/shop/SessionOfferPromo";
import { SiteFooter } from "@/components/shop/SiteFooter";
import { SiteHeader } from "@/components/shop/SiteHeader";
import { SizeSheet } from "@/components/shop/SizeSheet";
import {
  HOME_DESCRIPTION,
  HOME_TITLE,
  PINTEREST_DOMAIN_VERIFY,
  SHARE_IMAGE,
  SITE_NAME,
  SITE_URL,
} from "@/data/site";
import { siteJsonLd } from "@/lib/structured-data";
import styles from "@/components/shop/shop.module.css";
import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: HOME_TITLE,
    template: `%s | ${SITE_NAME}`,
  },
  description: HOME_DESCRIPTION,
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "en_US",
    images: [SHARE_IMAGE],
  },
  twitter: { card: "summary_large_image" },
  verification: { other: { "p:domain_verify": PINTEREST_DOMAIN_VERIFY } },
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
            <VStack className={styles.masthead}>
              <GiveawayPromoBanner />
              <SiteHeader />
            </VStack>
            {children}
            <SiteFooter />
          </VStack>
          <SizeSheet />
          <BagSheet />
          <SessionOfferPromo />
          <AbandonSurvey />
        </Providers>
        <JsonLd data={siteJsonLd()} />
        <GaScripts />
        <ClarityScripts />
      </body>
    </html>
  );
}
