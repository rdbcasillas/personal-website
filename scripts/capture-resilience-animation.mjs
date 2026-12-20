// The Rational Resilience card shows that site's hero sketch drawing itself.
// This records it: a poster (the finished drawing) and a short silent MP4.
//
//   node scripts/capture-resilience-animation.mjs && node scripts/optimize-images.mjs
//
// The sketch is an SVG driven by CSS animations that play once on load, so
// rather than screen-recording in real time (dropped frames, timing jitter)
// every animation is paused and stepped to an exact timestamp per frame.
// Needs ffmpeg (`brew install ffmpeg`).
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const OUT = "/Users/vats/Programming/personal-website/src/assets/previews";
const FPS = 24;
// Below the site's nav bar: headline on the left, the whole sketch on the
// right. 768px is the narrowest layout that shows the sketch, which keeps it
// as large as possible inside a 16:10 card preview.
const VIEWPORT = { width: 768, height: 700 };
const CLIP = { x: 0, y: 100, width: 768, height: 480 };
const WIDTH = 762; // matches the other Tending previews in optimize-images.mjs

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 2 });
const page = await ctx.newPage();
await page.goto("https://rationalresilience.org", { waitUntil: "networkidle", timeout: 45000 });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(1000);

const duration = await page.evaluate(() => {
  const sketch = document.querySelector("svg.sketch.is-in");
  window.__anims = document.getAnimations().filter((a) => sketch.contains(a.effect.target));
  window.__anims.forEach((a) => a.pause());
  return Math.max(...window.__anims.map((a) => a.effect.getComputedTiming().endTime));
});
if (!Number.isFinite(duration) || duration <= 0) throw new Error("no sketch animations found; has the site changed?");

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "rr-frames-"));
const frames = Math.ceil((duration / 1000) * FPS) + 1;
for (let i = 0; i < frames; i++) {
  const t = Math.min(duration, (i * 1000) / FPS);
  await page.evaluate((t) => {
    for (const a of window.__anims) {
      a.currentTime = t;
      // A stroke that hasn't started drawing still shows its round line cap
      // as a stray dot on the live site; keep it out of the recording.
      a.effect.target.style.visibility = t <= a.effect.getTiming().delay ? "hidden" : "";
    }
  }, t);
  await page.screenshot({ path: path.join(tmp, `f${String(i).padStart(4, "0")}.png`), clip: CLIP });
}
// Poster: the finished drawing. The optimizer turns it into WebP.
await page.screenshot({ path: `${OUT}/rational-resilience.jpg`, type: "jpeg", quality: 90, clip: CLIP });
await browser.close();

execFileSync("ffmpeg", [
  "-y", "-loglevel", "error",
  "-framerate", String(FPS), "-i", path.join(tmp, "f%04d.png"),
  "-vf", `scale=${WIDTH}:-2:flags=lanczos,format=yuv420p`,
  "-c:v", "libx264", "-preset", "veryslow", "-crf", "24",
  "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
  "-movflags", "+faststart", "-an",
  `${OUT}/rational-resilience.mp4`,
]);
fs.rmSync(tmp, { recursive: true });

const kb = (fs.statSync(`${OUT}/rational-resilience.mp4`).size / 1024).toFixed(0);
console.log(`${frames} frames, ${(duration / 1000).toFixed(1)}s → rational-resilience.mp4 (${kb} KB)`);
console.log("now run: node scripts/optimize-images.mjs");
