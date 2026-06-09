// Full-page screenshot via Puppeteer.
// Usage: node screenshot.mjs <url> [label] [viewportWidth]
// Saves to ./temporary screenshots/screenshot-N[-label].png (auto-incremented, never overwritten).
import puppeteer from 'puppeteer';
import { mkdir, readdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const url = process.argv[2] || 'http://localhost:3000';
const label = process.argv[3] || '';
const width = parseInt(process.argv[4], 10) || 1440;

const outDir = join(ROOT, 'temporary screenshots');
await mkdir(outDir, { recursive: true });

// Find next index.
const files = await readdir(outDir).catch(() => []);
let max = 0;
for (const f of files) {
  const m = f.match(/^screenshot-(\d+)/);
  if (m) max = Math.max(max, parseInt(m[1], 10));
}
const n = max + 1;
const name = label ? `screenshot-${n}-${label}.png` : `screenshot-${n}.png`;
const outPath = join(outDir, name);

const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setViewport({ width, height: 900, deviceScaleFactor: 1 });
await page.goto(url, { waitUntil: 'networkidle0', timeout: 60000 });
// Let fonts/CDN settle.
await new Promise((r) => setTimeout(r, 800));
// Auto-scroll so IntersectionObserver reveal animations trigger across the full page.
await page.evaluate(async () => {
  await new Promise((resolve) => {
    let y = 0;
    const step = window.innerHeight * 0.6;
    const timer = setInterval(() => {
      window.scrollTo(0, y);
      y += step;
      if (y >= document.body.scrollHeight) { clearInterval(timer); resolve(); }
    }, 60);
  });
});
await new Promise((r) => setTimeout(r, 600));
await page.evaluate(() => window.scrollTo(0, 0));
await new Promise((r) => setTimeout(r, 400));
await page.screenshot({ path: outPath, fullPage: true });
await browser.close();
console.log(`Saved ${outPath}`);
