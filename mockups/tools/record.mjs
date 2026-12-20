// Renders demo.html frame by frame with Playwright and writes JPEG frames plus timeline.json.
// Usage: NODE_PATH=$(npm root -g) node record.mjs <outDir> [fps]   (or: node record.mjs --stills <outDir>)
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const stills = args[0] === "--stills";
if (stills) args.shift();
const out = resolve(args[0] || "frames");
const fps = Number(args[1] || 30);
mkdirSync(out, { recursive: true });

const browser = await chromium.launch();

if (stills) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(resolve(here, "../index.html")).href);
  await page.screenshot({ path: resolve(out, "gallery.png"), fullPage: true });
  const figures = page.locator("figure");
  const n = await figures.count();
  for (let i = 0; i < n; i++) {
    const name = (await figures.nth(i).locator("figcaption").innerText()).toLowerCase().replace(/[^a-z0-9]+/g, "-");
    await figures.nth(i).locator(".phone").screenshot({ path: resolve(out, `${String(i + 1).padStart(2, "0")}-${name}.png`) });
  }
  console.log(`wrote ${n} stills and gallery.png`);
} else {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(resolve(here, "../demo.html")).href + "?capture");
  const timeline = await page.evaluate(() => window.TIMELINE);
  writeFileSync(resolve(out, "timeline.json"), JSON.stringify({ ...timeline, fps }));
  const frames = Math.round(timeline.total * fps);
  for (let f = 0; f < frames; f++) {
    await page.evaluate((t) => window.renderAt(t), f / fps);
    await page.screenshot({ path: resolve(out, `f${String(f).padStart(5, "0")}.jpg`), type: "jpeg", quality: 95 });
    if (f % 300 === 0) console.log(`frame ${f}/${frames}`);
  }
  console.log(`wrote ${frames} frames`);
}
await browser.close();
