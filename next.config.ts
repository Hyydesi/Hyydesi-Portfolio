import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // 75 is Next's default; the large pictures ask for 90 so they stay sharp
    // on wide screens.
    qualities: [75, 90],
    // AVIF where the browser takes it (a third or so lighter than WebP at the
    // same look), WebP everywhere else.
    formats: ["image/avif", "image/webp"],
    // Next's widths run to 3840, which a full-bleed hero asks for on any
    // wide screen; 2560 is already more than a 1440 window at 2x needs.
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2560],
    // A transformed picture is kept a day rather than Next's 60 seconds, so a
    // visitor is rarely the one who waits for it to be made. A picture
    // replaced under the same name can show its old version for up to a day.
    minimumCacheTTL: 86400,
  },
  // The Playground is the Universe now; old links still land on it.
  async redirects() {
    return [{ source: "/playground", destination: "/universe", permanent: true }];
  },
};

export default nextConfig;
