import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Eisenhower Note",
    short_name: "Eisenhower",
    description: "Decide what matters. Commit time to it.",
    // The installed app opens on the workspace. `id` stays "/" (what it
    // was by default when start_url was "/"), so phones that installed the
    // app before /matrix keep treating it as the same app.
    id: "/",
    start_url: "/matrix",
    display: "standalone",
    // Departure Board tokens as hex: --background (light) and --band, the
    // navy header, so the installed app's title bar matches the header.
    background_color: "#f1f4f8",
    theme_color: "#142546",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
