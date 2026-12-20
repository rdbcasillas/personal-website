import { chromium } from "playwright";

// Previews for the "Interactive explainers" block in WorkSection.
// These are long pages whose top is mostly whitespace, so each entry names the
// element worth shooting rather than taking a viewport screenshot.
//
//   selector  the figure to capture
//   scrolly   if set, the figure is pinned inside a scroll-driven section: step
//             through it to this fraction (0-1) so the animation has played out
//   hideSteps CSS for narration cards that overlap the figure on the source site
//   scale     device pixel ratio for small figures (default 1.5)
//   width     viewport width, when the phone layout frames the figure better
//   scrollTo  scroll this into view instead of the figure (for a pinned figure
//             whose state depends on which chapter is on screen)
//   clickText click this control first, to put the figure in its telling state
//   settle    ms to wait before shooting (default 1500)
const OUT = "/Users/vats/Programming/personal-website/src/assets/previews";

const pieces = [
  {
    file: "explainer-erased.jpg",
    url: "https://explorables.netlify.app/erased-from-the-roll/",
    // The sample electoral roll in the hero: 42 voters, 6 stamped DELETED.
    // It is only 445px wide on the page, so shoot it denser than the others.
    selector: "#roll",
    scale: 2.25,
  },
  {
    file: "explainer-polycrisis.jpg",
    url: "https://explorables.netlify.app/polycrisis/",
    // The hero toggle, flipped to "entangled": the picture the paper is about.
    selector: "figure.hero-fig",
    clickText: "Crises entangled",
    // Idle pulse dots park at the SVG origin and show as a red speck in the
    // figure's corner; only the ones in flight have coordinates.
    hideSteps: "circle.h-part:not([cx])",
    scale: 2.25,
  },
  {
    file: "explainer-bathtub.jpg",
    url: "https://explorables.netlify.app/climate-bathtub/",
    // The pinned tank, at the chapter where it stands for the atmosphere
    // (emissions in, CO2 level, oceans and land out). On a phone it docks as a
    // 16:10 band, which is exactly the card's crop.
    selector: "#stage",
    scrollTo: "#c4stock",
    width: 390,
    scale: 2.6,
    settle: 3000,
    hideSteps: "#tankHide",
  },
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

// Pass a substring of a filename to shoot only that piece, so adding one
// explainer doesn't re-shoot (and churn) the committed previews of the rest:
//   node scripts/capture-explainers.mjs erased
const only = process.argv[2];
const browser = await chromium.launch();

for (const piece of pieces) {
  if (only && !piece.file.includes(only)) continue;
  const ctx = await browser.newContext({
    viewport: { width: piece.width ?? 1280, height: 800 },
    deviceScaleFactor: piece.scale ?? 1.5,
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
      const anchor = piece.scrollTo ? page.locator(piece.scrollTo) : target;
      await anchor.scrollIntoViewIfNeeded();
    }
    await page.waitForTimeout(piece.settle ?? 1500);

    if (piece.clickText) {
      await page.getByText(piece.clickText, { exact: true }).first().click();
      await page.waitForTimeout(2500);
    }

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
