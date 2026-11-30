import type { NextConfig } from "next";

/** Set in CI for GitHub Pages (`/ring-cards` project site). Empty for local `next dev`. */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const isStaticExport = process.env.STATIC_EXPORT === "1";

const nextConfig: NextConfig = {
  ...(isStaticExport
    ? {
        // Static HTML for GitHub Pages. Disables PPR flags that conflict with export.
        output: "export" as const,
        trailingSlash: true,
        images: { unoptimized: true, qualities: [75, 90] },
      }
    : {
        // Self-hosted (Lightsail): compact Node server with API routes.
        output: "standalone" as const,
        cacheComponents: true,
        partialPrefetching: true,
        images: { qualities: [75, 90] },
      }),
  basePath: basePath || undefined,
  // Cloudflare quick tunnels (and similar) load /_next assets cross-origin in
  // dev; without this the HTML renders but client JS never hydrates, so
  // ClickableCard surface clicks do nothing.
  allowedDevOrigins: ["*.trycloudflare.com"],
};

export default nextConfig;
