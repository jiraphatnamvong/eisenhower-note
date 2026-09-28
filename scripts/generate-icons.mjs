#!/usr/bin/env node
// Draw the app icons from the brand mark (components/app-shell/brand-mark.tsx):
// four quadrant plates in matrix order on the navy header band. Colours are
// the light-theme tokens from src/app/globals.css, as hex.
//
//   node scripts/generate-icons.mjs
//
// Writes src/app/icon.svg (browser tab), src/app/favicon.ico (older browsers
// and search results), src/app/apple-icon.png (iOS home screen),
// public/icon-192.png, icon-512.png, icon-maskable-512.png (PWA), and the
// link-preview image src/app/opengraph-image.png (+ twitter-image.png).

import { writeFileSync } from "node:fs";
import path from "node:path";

import { chromium } from "playwright";

const root = path.resolve(import.meta.dirname, "..");

const BAND = "#142546"; // --band
const BAND_FOREGROUND = "#f8f9fb"; // --band-foreground
const BAND_MUTED = "#b3bed2"; // --band-muted
const PLATES = ["#d02c2a", "#137d41", "#2466c3", "#676f7e"]; // --q1 … --q4
const QUADRANTS = ["Do", "Schedule", "Delegate", "Delete"];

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
// favicon.ico: the mark at 16, 32 and 48 px, as PNGs inside one ICO file.
const icoSizes = [16, 32, 48];
const icoImages = [];
for (const size of icoSizes) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    `<html><body style="margin:0;background:transparent">${iconSvg(size, { mark: 0.72, radius: size * 0.18 })}</body></html>`,
  );
  icoImages.push(
    await page.locator("svg").screenshot({ omitBackground: true }),
  );
}
writeFileSync(path.join(root, "src/app/favicon.ico"), ico(icoSizes, icoImages));
console.log("  src/app/favicon.ico (16, 32, 48px)");

// Link-preview image (Open Graph / Twitter), 1200×630, in the app's fonts.
await page.setViewportSize({ width: 1200, height: 630 });
await page.setContent(shareCardHtml(), { waitUntil: "networkidle" });
await page.evaluate(() => document.fonts.ready);
for (const file of [
  "src/app/opengraph-image.png",
  "src/app/twitter-image.png",
]) {
  await page.screenshot({ path: path.join(root, file) });
  console.log(`  ${file} (1200×630)`);
}
const alt = `Eisenhower Note: the four quadrants Do, Schedule, Delegate and Delete. Decide what matters. Commit time to it.`;
for (const file of [
  "src/app/opengraph-image.alt.txt",
  "src/app/twitter-image.alt.txt",
]) {
  writeFileSync(path.join(root, file), alt); // no trailing newline: it would land in the tag
}

await browser.close();
console.log("  src/app/icon.svg");

/** An ICO file holding the given PNGs (one directory entry per size). */
function ico(sizes, pngs) {
  const header = Buffer.alloc(6 + 16 * pngs.length);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(pngs.length, 4);
  let offset = header.length;
  pngs.forEach((png, i) => {
    const entry = 6 + 16 * i;
    header.writeUInt8(sizes[i] % 256, entry); // width (0 means 256)
    header.writeUInt8(sizes[i] % 256, entry + 1); // height
    header.writeUInt8(0, entry + 2); // palette size
    header.writeUInt8(0, entry + 3); // reserved
    header.writeUInt16LE(1, entry + 4); // colour planes
    header.writeUInt16LE(32, entry + 6); // bits per pixel
    header.writeUInt32LE(png.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += png.length;
  });
  return Buffer.concat([header, ...pngs]);
}

/** The share card: the mark and wordmark on the navy band, the tagline, and
 *  the four quadrant plates in matrix order. */
function shareCardHtml() {
  const plates = QUADRANTS.map(
    (label, i) => `
      <div class="q">
        <span class="plate" style="background:${PLATES[i]}">${i + 1}</span>
        <span>${label}</span>
      </div>`,
  ).join("");
  return `<!doctype html><html><head>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wght@500&family=Archivo+Narrow:wght@700&display=block">
    <style>
      * { box-sizing: border-box; margin: 0; }
      body { width: 1200px; height: 630px; background: ${BAND}; color: ${BAND_FOREGROUND};
             font-family: Archivo, sans-serif; display: flex; flex-direction: column;
             justify-content: center; padding: 0 96px; gap: 44px; }
      .head { display: flex; align-items: center; gap: 40px; }
      .name { font-family: "Archivo Narrow", sans-serif; font-weight: 700;
              font-size: 92px; letter-spacing: 0.02em; line-height: 1; text-transform: uppercase;
              white-space: nowrap; }
      .tag { color: ${BAND_MUTED}; font-size: 40px; font-weight: 500; margin-top: 18px; }
      .row { display: flex; gap: 36px; font-family: "Archivo Narrow", sans-serif;
             font-weight: 700; font-size: 34px; text-transform: uppercase; letter-spacing: 0.04em; }
      .q { display: flex; align-items: center; gap: 14px; }
      .plate { width: 52px; height: 52px; border-radius: 5px; display: grid; place-items: center;
               color: #fff; font-size: 32px; }
    </style></head><body>
    <div class="head">
      ${iconSvg(168, { mark: 1, radius: 0 }).replace(`fill="${BAND}"`, 'fill="none"')}
      <div><div class="name">Eisenhower Note</div>
      <div class="tag">Decide what matters. Commit time to it.</div></div>
    </div>
    <div class="row">${plates}</div>
  </body></html>`;
}
