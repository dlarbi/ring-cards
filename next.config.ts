import type { NextConfig } from "next";

/** Optional sub-path for the app. Empty on Lightsail and in local `next dev`. */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  // Self-hosted (Lightsail): compact Node server with API routes.
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    qualities: [75, 90],
    // Cap srcset so desktop retina never asks the optimizer for 2048/3840w variants.
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
  },
  basePath: basePath || undefined,
  // Cloudflare quick tunnels (and similar) load /_next assets cross-origin in
  // dev; without this the HTML renders but client JS never hydrates, so
  // ClickableCard surface clicks do nothing.
  allowedDevOrigins: ["*.trycloudflare.com"],
  async redirects() {
    return [
      // Retired Knee Strike (ring-hit-94): keep old PDP and variant URLs working.
      {
        source: "/poster/ring-hit-94",
        destination: "/collections/muay-thai-gifts",
        permanent: true,
      },
      {
        source: "/poster/ring-hit-94/:variant",
        destination: "/collections/muay-thai-gifts",
        permanent: true,
      },
      // Retired Kickline 91: keep old PDP and variant URLs working.
      {
        source: "/poster/kickline-91",
        destination: "/poster/ring-shot-94",
        permanent: true,
      },
      {
        source: "/poster/kickline-91/:variant",
        destination: "/poster/ring-shot-94/:variant",
        permanent: true,
      },
      // Retired A3 variants → live 13 × 19 (s13x19) equivalents.
      {
        source: "/poster/:slug/a3-:finish-:frame",
        destination: "/poster/:slug/s13x19-:finish-:frame",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
