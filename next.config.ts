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
  // Old addresses keep working: permanent (308), straight to the new page,
  // and kept for good (docs/SPEC.md "URLs"). Moves that depend on a query
  // value (?mode=sign-up, ?note=<id>) are made by their pages instead,
  // because a redirect here would carry the old query along.
  async redirects() {
    return [
      { source: "/welcome", destination: "/", permanent: true },
      { source: "/review", destination: "/dashboard", permanent: true },
    ];
  },
};

export default nextConfig;
