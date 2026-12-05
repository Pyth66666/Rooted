import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const nextConfig: NextConfig = {
  // The only raster image is a pre-optimised 119 KB WebP; skip the image optimiser,
  // which would otherwise need a paid Cloudflare Images binding.
  images: { unoptimized: true },
  // The cinematic pitch is a static Three.js page in public/pitch; serve it at /pitch.
  async rewrites() {
    return [{ source: "/pitch", destination: "/pitch/index.html" }];
  },
};

export default nextConfig;

// Gives `next dev` access to Cloudflare bindings (such as SCAN_LIMITER) from wrangler.jsonc.
initOpenNextCloudflareForDev();
