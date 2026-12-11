import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  output: "standalone",
  experimental: { globalNotFound: true },
  images: {
    // The viewer's renders (orbit frames, side stills) live on the Lumiere CDN; phones get
    // 1080px variants through /_next/image (viewer/media.ts).
    remotePatterns: [new URL("https://images.lumiere.onreman.com/uploads/**")],
    qualities: [75],
    // Upstream sends immutable 1-year caching; keep optimized copies at least 31 days.
    minimumCacheTTL: 2678400,
  },
};

export default nextConfig;
