#!/usr/bin/env node
// Draw the app icons from the brand mark (components/app-shell/brand-mark.tsx):
// four quadrant plates in matrix order on the navy header band. Colours are
// the light-theme tokens from src/app/globals.css, as hex.
//
//   node scripts/generate-icons.mjs
//
// Writes src/app/icon.svg (browser tab), src/app/apple-icon.png (iOS home
// screen) and public/icon-192.png, icon-512.png, icon-maskable-512.png (PWA).

import { writeFileSync } from "node:fs";
import path from "node:path";

import { chromium } from "playwright";

const root = path.resolve(import.meta.dirname, "..");

const BAND = "#142546"; // --band
const PLATES = ["#d02c2a", "#137d41", "#2466c3", "#676f7e"]; // --q1 … --q4

/**
 * An icon `size` px square. `mark` is the plates' share of the width;
 * `radius` rounds the background (0 = full bleed, for masks the OS applies).
 */
function iconSvg(size, { mark, radius }) {
  const area = size * mark;
  const gap = area * 0.1;
  const plate = (area - gap) / 2;
  const origin = (size - area) / 2;
  const corner = plate * 0.1;
  const rects = PLATES.map((fill, i) => {
    const x = origin + (i % 2) * (plate + gap);
    const y = origin + Math.floor(i / 2) * (plate + gap);
    return `<rect x="${x}" y="${y}" width="${plate}" height="${plate}" rx="${corner}" fill="${fill}"/>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${radius}" fill="${BAND}"/>${rects}</svg>`;
}

const PNGS = [
  // Maskable: full bleed, plates inside the central 80% safe zone.
  ["public/icon-maskable-512.png", 512, { mark: 0.5, radius: 0 }],
  ["public/icon-512.png", 512, { mark: 0.6, radius: 96 }],
  ["public/icon-192.png", 192, { mark: 0.6, radius: 36 }],
  // iOS rounds the corners itself and wants no transparency.
  ["src/app/apple-icon.png", 180, { mark: 0.56, radius: 0 }],
];

writeFileSync(
  path.join(root, "src/app/icon.svg"),
  `${iconSvg(64, { mark: 0.66, radius: 12 })}\n`,
);

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [file, size, options] of PNGS) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    `<html><body style="margin:0;background:transparent">${iconSvg(size, options)}</body></html>`,
  );
  await page.locator("svg").screenshot({
    path: path.join(root, file),
    omitBackground: true,
  });
  console.log(`  ${file} (${size}px)`);
}
await browser.close();
console.log("  src/app/icon.svg");
