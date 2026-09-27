import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 75 is Next's default; the large pictures ask for 90 so they stay sharp
  // on wide screens.
  images: { qualities: [75, 90] },
};

export default nextConfig;
