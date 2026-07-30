import { chromium } from "playwright";

// Previews for the "Interactive explainers" block in WorkSection.
// These pieces are long scrollytelling pages, so a plain top-of-page shot is
// mostly whitespace. Each entry names a scroll offset that lands on the
// signature visual instead.
const OUT = "/Users/vats/Programming/personal-website/src/assets/previews";

const pieces = [
  {
    file: "explainer-neetleaks.jpg",
    url: "https://neetleaks.netlify.app",
    // The 180-question grid, scrolled far enough through its scrolly that the
    // "matched the guess paper" cells have filled in.
    selector: ".qgrid-wrap",
    progress: 0.97,
  },
];

const browser = await chromium.launch();

for (const piece of pieces) {
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1.5,
  });
  const page = await ctx.newPage();
  try {
    await page.goto(piece.url, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.waitForTimeout(2500);
    // Step through rather than jumping: the stages are IntersectionObserver-driven.
    await page.evaluate(async ({ selector, progress }) => {
      const scrolly = document.querySelector(selector).closest(".scrolly");
      const box = scrolly.getBoundingClientRect();
      const target = box.top + window.scrollY + box.height * progress;
      for (let y = 0; y <= target; y += 300) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 14));
      }
      window.scrollTo(0, target);
    }, piece);
    await page.waitForTimeout(1500);
    // The narration cards sit over the figure on that site, which reads as a
    // defect in a thumbnail. Hide them so the preview shows the graphic clean.
    await page.addStyleTag({ content: ".scrolly__steps .step { visibility: hidden !important; }" });
    await page.waitForTimeout(300);
    await page.locator(piece.selector).screenshot({
      path: `${OUT}/${piece.file}`,
      type: "jpeg",
      quality: 80,
    });
    console.log("captured", piece.url);
  } catch (e) {
    console.log("FAILED", piece.url, "-", e.message);
  }
  await ctx.close();
}

await browser.close();
