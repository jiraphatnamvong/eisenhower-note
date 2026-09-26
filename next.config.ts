import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The dev indicator sits over the phone tab bar and intercepts taps on
  // "Matrix" (breaking mobile e2e runs against `next dev`). Compile and
  // runtime errors still surface without it.
  devIndicators: false,
};

export default nextConfig;
