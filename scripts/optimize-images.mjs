// Resize + re-encode every asset in src/assets to WebP at ~2x its largest
// on-screen size, then delete the oversized original.
//
// The originals were straight off a camera or a full-resolution screenshot:
// reading-goliath.jpg was 1913x2850 (476 KB) to paint a 113px book spine.
// Targets below are 2x the widest rendering measured across 390-1920px
// viewports; nothing is ever upscaled.
//
// Requires cwebp (`brew install webp`). Re-run after adding a new preview, and
// add its target here first, otherwise it falls through to DEFAULT_WIDTH.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = "/Users/vats/Programming/personal-website/src/assets";
const DEFAULT_WIDTH = 900;
const QUALITY = 82;

// basename (no extension) → target width in px
const TARGETS = {
  "rationality-workshops": 764,
  "rational-resilience": 762,
  portal: 762,
  "epistemic-experiments": 762,
  "tool-algoma": 718,
  "tool-cadence": 718,
  "explainer-erased": 988,
  "explainer-polycrisis": 988,
  "explainer-bathtub": 988,
  "explainer-neetleaks": 988,
  "explainer-hamming": 988,
  "substack-latest": 1344,
  mousebraindev: 1060,
  "3dbrain": 1058,
  "lineage-bretvictor": 760,
  "lineage-schmachtenberger": 760,
  "lineage-sapolsky": 758,
  "lineage-jalanjalan": 410,
  "lineage-dawkins": 266,
  "lineage-gwern": 284,
  "lineage-lesswrong": 514,
  "reading-against-method": 226,
  "reading-resonance": 224,
  "reading-egan": 230,
  "reading-nutmeg": 220,
  "reading-metaphors": 212,
  "vatsal-workshop": 342,
  "vatsal-portrait": 200,
};

const files = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.(jpe?g|png)$/i.test(e.name)) files.push(p);
  }
})(ROOT);

let before = 0;
let after = 0;

for (const src of files.sort()) {
  const base = path.basename(src).replace(/\.(jpe?g|png)$/i, "");
  const out = path.join(path.dirname(src), `${base}.webp`);
  const [w] = execFileSync("sips", ["-g", "pixelWidth", src], { encoding: "utf8" })
    .match(/\d+/g)
    .slice(-1);
  // Never upscale: a 250px cover stays 250px even if the target is larger.
  const target = Math.min(Number(w), TARGETS[base] ?? DEFAULT_WIDTH);

  execFileSync("cwebp", [
    "-q", String(QUALITY),
    "-resize", String(target), "0",
    "-metadata", "none", // also strips the camera EXIF the originals carried
    "-quiet",
    src, "-o", out,
  ]);

  const b = fs.statSync(src).size;
  const a = fs.statSync(out).size;
  before += b;
  after += a;
  console.log(
    `${base.padEnd(28)} ${String(w).padStart(4)}px → ${String(target).padStart(4)}px   ` +
    `${(b / 1024).toFixed(0).padStart(4)}K → ${(a / 1024).toFixed(0).padStart(4)}K`
  );
  fs.unlinkSync(src);
}

console.log(
  `\ntotal ${(before / 1024 / 1024).toFixed(2)} MB → ${(after / 1024).toFixed(0)} KB ` +
  `(${(100 - (after / before) * 100).toFixed(0)}% smaller)`
);
