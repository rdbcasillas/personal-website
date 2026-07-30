import { chromium } from "playwright";

// Previews for the "Interactive explainers" block in WorkSection.
// These are long pages whose top is mostly whitespace, so each entry names the
// element worth shooting rather than taking a viewport screenshot.
//
//   selector  the figure to capture
//   scrolly   if set, the figure is pinned inside a scroll-driven section: step
//             through it to this fraction (0-1) so the animation has played out
//   hideSteps CSS for narration cards that overlap the figure on the source site
const OUT = "/Users/vats/Programming/personal-website/src/assets/previews";

const pieces = [
  {
    file: "explainer-neetleaks.jpg",
    url: "https://neetleaks.netlify.app",
    // The 180-question grid, far enough in that the matched cells have filled.
    selector: ".qgrid-wrap",
    scrolly: 0.97,
    hideSteps: ".scrolly__steps .step",
  },
  {
    file: "explainer-hamming.jpg",
    url: "https://explorables.netlify.app/you-and-your-research/",
    // The compound-interest widget: the one figure the reader can actually drive.
    selector: "#ci-e",
    closestFigure: true,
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

    const target = piece.closestFigure
      ? page.locator(piece.selector).locator("xpath=ancestor::figure[1]")
      : page.locator(piece.selector);

    if (piece.scrolly) {
      // Step through rather than jumping: stages are IntersectionObserver-driven.
      await page.evaluate(async ({ selector, scrolly }) => {
        const section = document.querySelector(selector).closest(".scrolly");
        const box = section.getBoundingClientRect();
        const to = box.top + window.scrollY + box.height * scrolly;
        for (let y = 0; y <= to; y += 300) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 14));
        }
        window.scrollTo(0, to);
      }, piece);
    } else {
      await target.scrollIntoViewIfNeeded();
    }
    await page.waitForTimeout(1500);

    if (piece.hideSteps) {
      await page.addStyleTag({
        content: `${piece.hideSteps} { visibility: hidden !important; }`,
      });
      await page.waitForTimeout(300);
    }

    await target.screenshot({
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
