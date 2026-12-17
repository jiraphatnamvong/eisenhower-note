import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The dev indicator sits over the phone tab bar and intercepts taps on
  // "Matrix" (breaking mobile e2e runs against `next dev`). Compile and
  // runtime errors still surface without it.
  devIndicators: false,
  images: {
    // 90 is for the homepage's app screenshots: small UI text blurs at
    // the default 75. Next 16 only serves qualities listed here.
    qualities: [75, 90],
  },
};

export default nextConfig;
