import type { Metadata, Viewport } from "next";
import {
  Archivo,
  Archivo_Narrow,
  Geist_Mono,
  Noto_Sans_Thai,
} from "next/font/google";
import "./globals.css";

import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";

import { Providers } from "./providers";

// Archivo for task text; its Narrow cut for header bands, labels, and
// times (the board's condensed voice).
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
});
const archivoNarrow = Archivo_Narrow({
  variable: "--font-archivo-narrow",
  subsets: ["latin"],
});

// Archivo has no Thai letters. Noto Sans Thai (loopless, like signage)
// comes second in every stack, so Latin stays in Archivo and only Thai
// characters use it. Its width axis lets Thai in the condensed voice
// narrow to match Archivo Narrow (see `caps`). Not preloaded: the file
// (one per subset, all weights and widths) downloads only on a page that
// shows Thai, so the homepage stays light.
const notoSansThai = Noto_Sans_Thai({
  variable: "--font-thai",
  subsets: ["thai"],
  axes: ["wdth"],
  preload: false,
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  // Makes relative URLs (share image, canonical) absolute in link previews.
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_NAME, template: `%s — ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  // The share image itself is src/app/opengraph-image.png (+ twitter-image).
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: SITE_NAME,
  },
};

// Browser and phone chrome in the header band's navy (DESIGN.md: Enamel
// Navy), the same in light and dark mode.
export const viewport: Viewport = { themeColor: "#142546" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${archivo.variable} ${archivoNarrow.variable} ${notoSansThai.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
