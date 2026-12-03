import type { NextConfig } from "next";

/** Optional sub-path for the app. Empty on Lightsail and in local `next dev`. */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  // Self-hosted (Lightsail): compact Node server with API routes.
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  images: { qualities: [75, 90] },
  basePath: basePath || undefined,
  // Cloudflare quick tunnels (and similar) load /_next assets cross-origin in
  // dev; without this the HTML renders but client JS never hydrates, so
  // ClickableCard surface clicks do nothing.
  allowedDevOrigins: ["*.trycloudflare.com"],
};

export default nextConfig;
