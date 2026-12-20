import { chromium } from "playwright";

const OUT = "/Users/vats/Programming/personal-website/src/assets/previews";

const sites = [
  { file: "rationality-workshops.jpg", url: "https://rationalityworkshops.com" },
  // Rational Resilience is recorded as an animation instead: see
  // capture-resilience-animation.mjs.
  { file: "portal.jpg", url: "https://enterportal.org" },
  { file: "epistemic-experiments.jpg", url: "https://www.epistemic-experiments.org" },
];

// `node scripts/capture-previews.mjs epistemic` shoots only the matching
// site, leaving the other committed previews alone.
const only = process.argv[2];

const browser = await chromium.launch();

for (const site of sites.filter((s) => !only || s.file.includes(only))) {
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1.5,
  });
  const page = await ctx.newPage();
  try {
    await page.goto(site.url, { waitUntil: "networkidle", timeout: 30000 });
    await page.waitForTimeout(1500);
    await page.screenshot({
      path: `${OUT}/${site.file}`,
      type: "jpeg",
      quality: 78,
      clip: { x: 0, y: 0, width: 1280, height: 800 },
    });
    console.log("captured", site.url);
  } catch (e) {
    console.log("FAILED", site.url, "-", e.message);
  }
  await ctx.close();
}

await browser.close();
console.log("done");
