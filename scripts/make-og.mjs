// Renders the 1200x630 social card to public/og.jpg.
//
// The old og.jpg was a raw 1200x800 camera file: the wrong aspect (so every
// platform cropped it differently), no name, no context, and Canon EXIF still
// attached. This draws the site's own paper aesthetic instead, so a shared link
// looks like the site it points at.
//
// Source photo lives at scripts/assets/og-portrait.jpg. It sits outside
// src/assets on purpose: it is not part of the Vite pipeline, and keeping it
// here means re-running this script never eats its own input.
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const HERE = path.dirname(new URL(import.meta.url).pathname);
const OUT = path.join(HERE, "..", "public", "og.jpg");
const photo = fs.readFileSync(path.join(HERE, "assets", "og-portrait.jpg")).toString("base64");

const html = `<!doctype html>
<html><head><meta charset="utf-8"><style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    width: 1200px; height: 630px; overflow: hidden;
    display: flex; align-items: center; gap: 56px;
    padding: 0 72px;
    background:
      linear-gradient(90deg, rgba(24,39,36,0.05) 1px, transparent 1px) 0 0 / 40px 40px,
      linear-gradient(180deg, rgba(24,39,36,0.05) 1px, transparent 1px) 0 0 / 40px 40px,
      #f5f3ec;
    font-family: Georgia, "Times New Roman", serif;
    color: #182724;
  }
  .copy { flex: 1 1 auto; }
  h1 { font-size: 84px; line-height: 0.98; letter-spacing: -0.02em; }
  .rule { width: 76px; height: 3px; background: #0f7b66; margin: 24px 0 22px; }
  p {
    font-size: 25px; line-height: 1.46; color: #5b6967;
    max-width: 21.5em;
    /* keeps the last line from collapsing to a single orphaned word */
    text-wrap: pretty;
    font-family: "Avenir Next", "Helvetica Neue", Helvetica, Arial, sans-serif;
  }
  .url {
    position: absolute; left: 72px; bottom: 54px;
    font-family: "SFMono-Regular", Menlo, Consolas, monospace;
    font-size: 17px; letter-spacing: 0.08em; text-transform: uppercase; color: #5b6967;
  }
  /* Pinned polaroid, the same object the hero board is built from. */
  .polaroid {
    position: relative; flex: 0 0 auto;
    width: 344px; padding: 15px 15px 56px;
    background: #fffaf0;
    box-shadow: 0 20px 46px rgba(24,39,36,0.20), 0 2px 0 rgba(24,39,36,0.06);
    transform: rotate(-2.2deg);
  }
  .polaroid img { display: block; width: 100%; height: 246px; object-fit: cover; object-position: 50% 34%; }
  .cap {
    position: absolute; left: 0; right: 0; bottom: 20px; text-align: center;
    font-family: "SFMono-Regular", Menlo, Consolas, monospace;
    font-size: 13px; letter-spacing: 0.06em; text-transform: uppercase; color: #5b6967;
  }
  .pin {
    position: absolute; top: -9px; left: 50%; margin-left: -9px;
    width: 18px; height: 18px; border-radius: 50%; background: #d75f49;
    box-shadow: 0 3px 6px rgba(24,39,36,0.32), inset 0 -2px 3px rgba(0,0,0,0.18);
  }
</style></head>
<body>
  <div class="copy">
    <h1>Vatsal&nbsp;Mehra</h1>
    <div class="rule"></div>
    <p>I coach individuals, run workshops, build tools, and design communities
       that help people think more clearly, learn more deeply, and make better
       decisions about how to live and work.</p>
  </div>
  <div class="polaroid">
    <span class="pin"></span>
    <img src="data:image/jpeg;base64,${photo}" alt="">
    <span class="cap">Delhi · 2025</span>
  </div>
  <span class="url">vatsalmehra.com</span>
</body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 });
await page.setContent(html, { waitUntil: "load" });
await page.waitForTimeout(400);
await page.screenshot({ path: OUT, type: "jpeg", quality: 88, clip: { x: 0, y: 0, width: 1200, height: 630 } });
await browser.close();

console.log(`wrote ${OUT} (${(fs.statSync(OUT).size / 1024).toFixed(0)} KB)`);
