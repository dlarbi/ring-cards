import type { Metadata, Viewport } from "next";
import "@fontsource/kanit/900.css";
import "@fontsource/kanit/800-italic.css";
import "@fontsource/kanit/900-italic.css";
import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Dean Larbi — Muay Thai fight-card posters",
  description:
    "Classic Thai fight cards — redrawn, restored and printed to order from A4 to A1. Muay Thai posters by Dean Larbi.",
};

export const viewport: Viewport = {
  themeColor: "#0c0a09",
  colorScheme: "dark",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-theme="dark">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
