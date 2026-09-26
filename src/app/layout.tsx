import type { Metadata } from "next";
import { Archivo, Archivo_Narrow, Geist_Mono } from "next/font/google";
import "./globals.css";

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

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Eisenhower Note",
  description: "Decide what matters. Commit time to it.",
  applicationName: "Eisenhower Note",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Eisenhower Note",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${archivo.variable} ${archivoNarrow.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
