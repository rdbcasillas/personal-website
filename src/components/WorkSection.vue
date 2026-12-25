<script setup>
import InkSketch from "./InkSketch.vue";
import { ref, nextTick, onMounted, onBeforeUnmount } from "vue";
import { useBoardReveal } from "../composables/useBoardReveal.js";
import previewWorkshops from "../assets/previews/rationality-workshops.webp";
import previewResilience from "../assets/previews/rational-resilience.webp";
import videoResilience from "../assets/previews/rational-resilience.mp4";
import previewPortal from "../assets/previews/portal.webp";
import previewEpistemic from "../assets/previews/epistemic-experiments.webp";
import previewSubstack from "../assets/previews/substack-latest.webp";
import latestEssay from "../data/substack-latest.json";
import previewAlgoma from "../assets/previews/tool-algoma.webp";
import previewCadence from "../assets/previews/tool-cadence.webp";
import previewErased from "../assets/previews/explainer-erased.webp";
import previewPolycrisis from "../assets/previews/explainer-polycrisis.webp";
import previewBathtub from "../assets/previews/explainer-bathtub.webp";
import previewNeetLeaks from "../assets/previews/explainer-neetleaks.webp";
import previewHamming from "../assets/previews/explainer-hamming.webp";

// Flagship, currently-active projects. Each shows a live snapshot of the site.
const building = [
  {
    name: "Rational Resilience",
    status: "Active",
    url: "https://rationalresilience.org",
    // The site's hero sketch drawing itself; `preview` is the finished
    // drawing and doubles as the video's poster.
    preview: previewResilience,
    video: videoResilience,
    tagline:
      "One-to-one coaching for working through messy decisions, understanding yourself better, and making progress on what matters to you.",
  },
  {
    name: "Epistemic Experiments",
    status: "Active",
    url: "https://www.epistemic-experiments.org",
    preview: previewEpistemic,
    tagline:
      "A small community for testing better ways to think, talk, and learn together. I run it with three friends, hosting online sessions and retreats.",
  },
  {
    name: "Rationality Workshops",
    status: "Active",
    url: "https://rationalityworkshops.com",
    preview: previewWorkshops,
    tagline:
      "Workshops on practical rationality: clearer thinking, calibration, and better decisions.",
  },
  {
    name: "Portal",
    status: "Active",
    url: "https://enterportal.org",
    preview: previewPortal,
    tagline: "A community for epistemic and personal growth.",
  },
];

// Little tools: everyday analog objects rebuilt as software, all live in use.
// Red X sits behind a login, so its preview is a faithful little SVG of the
// "don't break the chain" calendar instead of a screenshot.
const redXArt = (() => {
  const GX0 = 12, GY0 = 50, CW = 44, CH = 38, COLS = 7, ROWS = 4;
  const W = GX0 * 2 + COLS * CW;
  const H = GY0 + ROWS * CH + 14;
  const marks = new Set([10, 11, 12, 13, 14, 15]);
  let grid = "";
  for (let r = 0; r <= ROWS; r++) {
    const y = GY0 + r * CH;
    grid += `<line x1="${GX0}" y1="${y}" x2="${GX0 + COLS * CW}" y2="${y}" stroke="rgba(24,39,36,0.13)" stroke-width="1"/>`;
  }
  for (let c = 0; c <= COLS; c++) {
    const x = GX0 + c * CW;
    grid += `<line x1="${x}" y1="${GY0}" x2="${x}" y2="${GY0 + ROWS * CH}" stroke="rgba(24,39,36,0.13)" stroke-width="1"/>`;
  }
  let cells = "", xs = "";
  for (let i = 0; i < COLS * ROWS; i++) {
    const n = i + 1;
    const c = i % COLS, r = (i - c) / COLS;
    const x = GX0 + c * CW, y = GY0 + r * CH;
    cells += `<text x="${x + 7}" y="${y + 15}" font-family="SFMono-Regular,Menlo,monospace" font-size="11" fill="rgba(24,39,36,0.5)">${n}</text>`;
    if (marks.has(n)) {
      const cx = x + CW / 2, cy = y + CH / 2 + 1;
      xs += `<path d="M${cx - 12},${cy - 9} Q${cx},${cy - 2} ${cx + 12},${cy + 9}" fill="none" stroke="#c0271c" stroke-width="3.2" stroke-linecap="round"/>`
         +  `<path d="M${cx + 12},${cy - 9} Q${cx},${cy + 2} ${cx - 12},${cy + 9}" fill="none" stroke="#c0271c" stroke-width="3.2" stroke-linecap="round"/>`;
    }
  }
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style="display:block" xmlns="http://www.w3.org/2000/svg">`
    + `<rect x="0" y="0" width="${W}" height="${H}" fill="#fbf4e4"/>`
    + `<text x="${GX0 + 2}" y="30" font-family="Georgia,serif" font-size="20" fill="#3a2f1c">July</text>`
    + `<text x="${W - 12}" y="30" text-anchor="end" font-family="SFMono-Regular,Menlo,monospace" font-size="11" fill="#8a7c6e">current 6 · best 7</text>`
    + grid + cells + xs + `</svg>`;
})();

// The Canvas runs locally off a repo, so its preview is a small SVG of the
// board: tilted project notes with tape, on the dotted canvas.
const canvasArt = (() => {
  const W = 340, H = 212;
  let dots = "";
  for (let y = 8; y < H; y += 14) {
    for (let x = 8; x < W; x += 14) {
      dots += `<circle cx="${x}" cy="${y}" r="1" fill="rgba(24,39,36,0.13)"/>`;
    }
  }
  const notes = [
    { x: 24, y: 54, w: 86, h: 66, rot: -2.5, fill: "#fbc9d8", label: "Workshops" },
    { x: 128, y: 44, w: 92, h: 70, rot: 1.6, fill: "#b8ead6", label: "Portal/EE" },
    { x: 236, y: 58, w: 82, h: 62, rot: -1.2, fill: "#bcd8fb", label: "Music" },
    { x: 52, y: 132, w: 88, h: 60, rot: 1.9, fill: "#e0d0fb", label: "Writing" },
    { x: 160, y: 138, w: 90, h: 58, rot: -1.8, fill: "#fbdcb6", label: "Income/Job" },
  ];
  const cards = notes
    .map((n) => {
      const cx = n.x + n.w / 2;
      return (
        `<g transform="rotate(${n.rot} ${cx} ${n.y + n.h / 2})">`
        + `<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="2" fill="${n.fill}"/>`
        + `<rect x="${cx - 12}" y="${n.y - 5}" width="24" height="10" fill="rgba(255,255,255,0.72)"/>`
        + `<text x="${cx}" y="${n.y + n.h / 2 + 2}" text-anchor="middle" font-family="Georgia,serif" font-size="11" fill="#3a3330">${n.label}</text>`
        + `<text x="${cx}" y="${n.y + n.h / 2 + 15}" text-anchor="middle" font-family="SFMono-Regular,Menlo,monospace" font-size="6.5" letter-spacing="0.9" fill="rgba(58,51,48,0.5)">ALL DONE ✓</text>`
        + `</g>`
      );
    })
    .join("");
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style="display:block" xmlns="http://www.w3.org/2000/svg">`
    + `<rect x="0" y="0" width="${W}" height="${H}" fill="#efece1"/>`
    + dots
    + `<rect x="16" y="10" width="${W - 32}" height="24" rx="12" fill="#fffaf0" stroke="rgba(24,39,36,0.12)"/>`
    + `<text x="30" y="26" font-family="Georgia,serif" font-size="12" fill="#3a3330">the <tspan fill="#d75f49">canvas</tspan></text>`
    + `<text x="${W - 30}" y="26" text-anchor="end" font-family="SFMono-Regular,Menlo,monospace" font-size="8" fill="#8a7c6e">8 projects · 0 open</text>`
    + cards
    + `</svg>`;
})();

const tools = [
  {
    name: "Algoma Library",
    eyebrow: "My home bookshelf, in 3D",
    url: "https://algomalibrary.netlify.app",
    preview: previewAlgoma,
    tagline:
      "A walk-through of my actual library: drift between shelves, pull any of 647 volumes, and read what's on it.",
  },
  {
    name: "Cadence",
    eyebrow: "The co-working ritual",
    url: "https://pomocoworking.netlify.app",
    preview: previewCadence,
    tagline:
      "A shared Pomodoro room. Pick one thing, go heads-down for 50 minutes alongside others, then compare notes on the break.",
  },
  {
    name: "Red X",
    eyebrow: "The wall calendar, online",
    url: "https://calstreak.netlify.app",
    art: redXArt,
    tagline:
      "Don't break the chain. Cross off each day you show up and watch the streak grow.",
  },
  {
    name: "The Canvas",
    eyebrow: "The pinboard for everything",
    url: "https://github.com/rdbcasillas/life-canvas",
    art: canvasArt,
    cta: "Install&nbsp;↗",
    tagline:
      "One infinite board for every project in my life. Notes you drag, zoom into, tie together with string, and pin what you're on right now.",
  },
];

// Long-form interactive pieces. Expect this list to grow; each entry is a
// standalone site, so `preview` comes from scripts/capture-explainers.mjs.
const explainers = [
  {
    name: "Erased from the Roll",
    eyebrow: "How do you delete 13 crore voters?",
    url: "https://explorables.netlify.app/erased-from-the-roll/",
    preview: previewErased,
    meta: "October 2026",
    tagline:
      "India's Election Commission has removed more than 13 crore names from draft voter lists, about 1 in 7. Two of the Commission's three members say important decisions were taken without them. This is the story of how a clean-up of voter lists turned into a demand that the Chief Election Commissioner resign.",
  },
  {
    name: "Polycrisis in Brief",
    eyebrow: "A visual summary of a 2025 review article",
    url: "https://explorables.netlify.app/polycrisis/",
    preview: previewPolycrisis,
    meta: "September 2026",
    tagline:
      "We're often told we live in a \"polycrisis\". This walks through one careful paper on what that word should mean: what makes today's crises tangle together, when a crisis really starts, and what helps. Six short chapters, about 12 minutes.",
  },
  {
    name: "The Climate Bathtub",
    eyebrow: "The question most MIT grad students got wrong",
    url: "https://explorables.netlify.app/climate-bathtub/",
    preview: previewBathtub,
    meta: "September 2026",
    tagline:
      "Carbon dioxide builds up in the atmosphere the way water fills a bathtub. As long as more flows in than drains out, the level keeps rising, even while the tap is being turned down. You work through it by drawing predictions and moving sliders, first with a tank of water and then with the atmosphere.",
  },
  {
    name: "The NEET Leaks",
    eyebrow: "India's biggest exam, broken twice",
    url: "https://neetleaks.netlify.app",
    preview: previewNeetLeaks,
    meta: "July 2026",
    tagline:
      "In 2024 the exam that decides who becomes a doctor in India leaked. A committee wrote the fix, and the government promised the Supreme Court it would be implemented. In 2026 it leaked again, on a bigger scale. This is the story of how trust in an exam collapses.",
  },
  {
    name: "You and Your Research",
    eyebrow: "Richard Hamming · Bell Labs, 1986",
    url: "https://explorables.netlify.app/you-and-your-research/",
    preview: previewHamming,
    meta: "July 2026",
    tagline:
      "Hamming's talk on why so few scientists do work that matters, and how to be one of the ones who do. I've always found it inspiring and wanted a version built for reading: the complete transcript split into sections, unfamiliar terms explained inline, and his compound-interest claim turned into a model you can drag.",
  },
];

const writing = {
  name: "Clear & Muddy",
  preview: previewSubstack,
  url: "https://vats.substack.com",
  tagline:
    "Essays on thinking, learning, and the things I'm working through.",
  // The newest essay and its cover (previewSubstack). Not hand-edited:
  // refresh both with scripts/capture-substack.mjs.
  latest: latestEssay,
};

const talks = [
  {
    title: "Widen the Model, Then Decide: Doing Good Amid the Dynamics of the Metacrisis",
    venue: "EAGx India, Delhi · Talk",
    date: "Sep 2026",
    url: "https://drive.google.com/file/d/1dYSA4aeywRq5lvFjjOdbBCFxqlqKy1zm/view",
    // Recording not out yet: link the slides and say so. When the video lands,
    // point `url` at it and drop `cta` and `pending`.
    cta: "Slides",
    pending: "Video soon",
  },
  {
    title: "Planning Fallacy: Why We Underestimate Time and How to Fix It",
    venue: "EAGx India, Delhi · Talk & Workshop",
    date: "Dec 2025",
    url: "https://www.youtube.com/watch?v=1RSSnqo2uzQ",
  },
  {
    title: "Calibration & Cognitive Biases Workshop",
    venue: "EAGx India, Bangalore",
    date: "Oct 2024",
    url: "https://drive.google.com/file/d/1IkbPGg17kKXka98Zaw8IYbka-p9T4RlQ/view",
    cta: "Slides",
  },
];

const sectionRef = ref(null);

// Animated card previews (a `video` on a Tending entry): play once when the
// card is properly in view, rest on the last frame, and replay on hover.
// With reduced motion the poster, which is the finished frame, is all you get.
const reducedMotion =
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function playFromStart(video) {
  if (reducedMotion || !video || (!video.paused && !video.ended)) return;
  video.currentTime = 0;
  // play() rejects where autoplay is blocked; the poster stays up instead.
  video.play().catch(() => {});
}

function replayPreview(event) {
  playFromStart(event.currentTarget.querySelector("video"));
}

let previewObserver = null;
onMounted(() => {
  if (reducedMotion || typeof IntersectionObserver === "undefined") return;
  previewObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        previewObserver.unobserve(entry.target);
        playFromStart(entry.target);
      });
    },
    { threshold: 0.75 }
  );
  sectionRef.value
    ?.querySelectorAll(".preview-video")
    .forEach((v) => previewObserver.observe(v));
});
onBeforeUnmount(() => previewObserver?.disconnect());

// Phones show the cards in a compact form with a thumbnail. There, a tap on a
// card opens it up (the picture grows to full width). Once open, its "Visit"
// link goes to the site and a tap anywhere else on it, the picture included,
// closes it again; opening one closes whichever was open. Wider screens are
// untouched: one click goes straight to the site.
const openCard = ref(null);
const compactCards =
  typeof window !== "undefined" ? window.matchMedia("(max-width: 560px)") : null;

function onCardTap(event, key) {
  if (!compactCards?.matches) return;
  if (openCard.value === key) {
    // open already: "Visit" goes to the site, a tap anywhere else closes it
    if (event.target.closest(".visit")) return;
    event.preventDefault();
    openCard.value = null;
    return;
  }
  event.preventDefault();
  const card = event.currentTarget;
  const before = card.getBoundingClientRect().top;
  openCard.value = key;
  nextTick(() => {
    // a card closing higher up would drag this one away from the finger
    window.scrollBy({ top: card.getBoundingClientRect().top - before, behavior: "instant" });
    playFromStart(card.querySelector("video"));
  });
}

useBoardReveal(sectionRef, [
  ".building-card",
  ".tool-card",
  ".explainer-card",
  ".polaroid, .sticky",
]);
</script>

<template>
  <section class="section work-section" id="work" ref="sectionRef">
    <InkSketch scene="work" label="Work" />
    <div class="section-intro">
      <h2>Things I'm building, writing, and exploring.</h2>
    </div>

    <!-- Tending: ongoing practices -->
    <p class="block-label">Tending</p>
    <div class="building-grid">
      <a
        v-for="p in building"
        :key="p.name"
        class="building-card"
        :class="{ 'is-open': openCard === p.name }"
        :href="p.url"
        target="_blank"
        rel="noopener"
        @mouseenter="replayPreview"
        @click="onCardTap($event, p.name)"
      >
        <span class="preview">
          <video
            v-if="p.video"
            class="preview-video"
            :src="p.video"
            :poster="p.preview"
            :aria-label="`${p.name} website preview`"
            muted
            playsinline
            preload="none"
          ></video>
          <img v-else :src="p.preview" :alt="`${p.name} website preview`" loading="lazy" />
        </span>
        <span class="building-body">
          <span class="building-head">
            <h3>{{ p.name }}</h3>
            <span class="status">{{ p.status }}</span>
          </span>
          <p>{{ p.tagline }}</p>
          <span class="visit">Visit&nbsp;↗</span>
        </span>
      </a>
    </div>

    <!-- Little tools -->
    <p class="block-label">Little tools</p>
    <p class="tools-intro">
      Small things I built for my own life: each an everyday analog object
      rebuilt as software. All in daily use; take one for a spin.
    </p>
    <div class="tools-grid">
      <a
        v-for="t in tools"
        :key="t.name"
        class="tool-card"
        :class="{ 'is-open': openCard === t.name }"
        :href="t.url"
        target="_blank"
        rel="noopener"
        @click="onCardTap($event, t.name)"
      >
        <span class="preview">
          <img
            v-if="t.preview"
            :src="t.preview"
            :alt="`${t.name} preview`"
            loading="lazy"
          />
          <!-- eslint-disable-next-line vue/no-v-html -->
          <span v-else class="tool-art" aria-hidden="true" v-html="t.art"></span>
        </span>
        <span class="tool-body">
          <span class="tool-eyebrow">{{ t.eyebrow }}</span>
          <span class="tool-head">
            <h3>{{ t.name }}</h3>
            <span class="live">
              <span class="live-dot" aria-hidden="true"></span>Live
            </span>
          </span>
          <p>{{ t.tagline }}</p>
          <!-- eslint-disable-next-line vue/no-v-html -->
          <span class="visit" v-html="t.cta || 'Visit&nbsp;↗'"></span>
        </span>
      </a>
    </div>

    <!-- Interactive explainers -->
    <p class="block-label">Interactive explainers</p>
    <p class="tools-intro">
      Long reads where the interface does some of the explaining: visuals that
      carry the argument, models you can play with. Now that building one is
      fast, I've been exploring what the form can do.
    </p>
    <div class="explainer-list">
      <a
        v-for="e in explainers"
        :key="e.name"
        class="explainer-card"
        :class="{ 'is-open': openCard === e.name }"
        :href="e.url"
        target="_blank"
        rel="noopener"
        @click="onCardTap($event, e.name)"
      >
        <span class="preview">
          <img :src="e.preview" :alt="`${e.name} preview`" loading="lazy" />
        </span>
        <span class="explainer-body">
          <span class="tool-eyebrow">{{ e.eyebrow }}</span>
          <span class="tool-head">
            <h3>{{ e.name }}</h3>
            <span class="explainer-meta">{{ e.meta }}</span>
          </span>
          <p>{{ e.tagline }}</p>
          <span class="visit">Read it&nbsp;↗</span>
        </span>
      </a>
    </div>
    <a
      class="board-link"
      href="https://explorables.netlify.app"
      target="_blank"
      rel="noopener"
    >
      See all explainers&nbsp;↗
    </a>

    <!-- Writing & talks: corkboard -->
    <p class="block-label">Writing &amp; talks</p>
    <InkSketch scene="writing" class="on-block-rule" />
    <div class="pinboard">
      <!-- Writing: pinned polaroid -->
      <div class="board-col">
        <span class="board-tag">Writing</span>
        <a
          class="polaroid"
          :href="writing.latest.url"
          target="_blank"
          rel="noopener"
        >
          <span class="pin pin-coral" aria-hidden="true"></span>
          <span class="polaroid-photo">
            <img
              :src="writing.preview"
              :alt="`${writing.name} · ${writing.latest.title}`"
              loading="lazy"
            />
          </span>
          <span class="polaroid-caption">
            <span class="polaroid-eyebrow">{{ writing.name }} · Substack</span>
            <span class="polaroid-title">Latest essay: “{{ writing.latest.title }}”</span>
            <span class="visit">Read&nbsp;↗</span>
          </span>
        </a>
        <a class="board-link" :href="writing.url" target="_blank" rel="noopener">
          Browse all essays&nbsp;↗
        </a>
      </div>

      <!-- Talks: sticky notes -->
      <div class="board-col">
        <span class="board-tag">Talks</span>
        <div class="sticky-stack">
          <component
            :is="t.url ? 'a' : 'div'"
            v-for="(t, i) in talks"
            :key="t.title"
            class="sticky"
            :class="[`sticky-${i % 2}`, { 'sticky-link': t.url }]"
            :href="t.url || null"
            :target="t.url ? '_blank' : null"
            :rel="t.url ? 'noopener' : null"
          >
            <span class="pin" :class="i % 2 === 0 ? 'pin-blue' : 'pin-green'" aria-hidden="true"></span>
            <span class="sticky-venue">{{ t.venue }}</span>
            <span class="sticky-title">{{ t.title }}</span>
            <span class="sticky-foot">
              <time>{{ t.date }}</time>
              <span v-if="t.pending" class="sticky-pending">{{ t.pending }}</span>
              <span v-if="t.url" class="sticky-watch">{{ t.cta || "Watch" }}&nbsp;↗</span>
            </span>
          </component>
        </div>
      </div>
    </div>

  </section>
</template>

<style scoped>
.section {
  padding-top: 16px;
  border-top: 1px solid var(--line);
}

.section-intro {
  max-width: 720px;
}


/* A drawing that stands on a block label's rule instead of the section's:
   up past the label's bottom margin and its 1px rule. */
.on-block-rule {
  --perch-lift: 19px;
}

.block-label {
  margin: 56px 0 18px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--line);
  color: var(--ink);
  font-family: var(--mono);
  font-size: 15px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

h3 {
  margin: 0;
  font-size: 22px;
  line-height: 1.15;
}

/* Currently building */
.building-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr));
  gap: 18px;
}

.building-card {
  position: relative;
  display: flex;
  flex-direction: column;
  border: 1px solid var(--line);
  background: rgba(255, 253, 248, 0.7);
  text-decoration: none;
  color: var(--ink);
  transition: transform 0.25s ease, box-shadow 0.25s ease;
}

/* Slight hand-placed scatter; cards straighten on hover */
.building-card:nth-child(3n + 1) { transform: rotate(-0.6deg); }
.building-card:nth-child(3n + 2) { transform: rotate(0.45deg); }
.building-card:nth-child(3n) { transform: rotate(-0.3deg); }

/* Translucent tape strip holding each card up */
.building-card::before {
  content: "";
  position: absolute;
  top: -11px;
  left: 50%;
  width: 88px;
  height: 24px;
  background: rgba(248, 242, 226, 0.65);
  border-left: 2px dotted rgba(24, 39, 36, 0.08);
  border-right: 2px dotted rgba(24, 39, 36, 0.08);
  box-shadow: 0 1px 3px rgba(24, 39, 36, 0.14);
  transform: translateX(-50%) rotate(-2deg);
  z-index: 3;
}

.building-card:nth-child(even)::before {
  transform: translateX(-50%) rotate(1.6deg);
}

.building-card:hover {
  transform: rotate(0deg) translateY(-4px);
  box-shadow: 0 16px 36px rgba(24, 39, 36, 0.14);
}

.preview {
  display: block;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  border-bottom: 1px solid var(--line);
  background: var(--paper-alt);
}

.preview img,
.preview video {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top center;
  transition: transform 0.4s ease;
}

/* iOS paints its own play button over a video it declines to autoplay
   (Low Power Mode); the poster alone is the right fallback there. */
.preview video::-webkit-media-controls-start-playback-button {
  display: none;
}

.building-card:hover .preview img,
.building-card:hover .preview video {
  transform: scale(1.04);
}

.building-body {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 20px 22px 22px;
  flex-grow: 1;
}

.building-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
}

.status {
  flex-shrink: 0;
  padding: 3px 9px;
  border-radius: 999px;
  background: rgba(15, 123, 102, 0.12);
  color: var(--green);
  font-family: var(--mono);
  font-size: 10px;
  text-transform: uppercase;
}

.building-card p {
  margin: 0;
  color: var(--muted);
  font-size: 15px;
  line-height: 1.5;
  flex-grow: 1;
}

.visit {
  font-family: var(--mono);
  font-size: 12px;
  text-transform: uppercase;
  color: var(--ink);
  border-bottom: 1px solid currentColor;
  align-self: flex-start;
}

/* Little tools — siblings of the building cards, flagged live not taped */
.tools-intro {
  max-width: 600px;
  margin: -6px 0 22px;
  color: var(--muted);
  font-size: 15px;
  line-height: 1.55;
}

.tools-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr));
  gap: 18px;
}

.tool-card {
  position: relative;
  display: flex;
  flex-direction: column;
  border: 1px solid var(--line);
  background: rgba(255, 253, 248, 0.7);
  text-decoration: none;
  color: var(--ink);
  transition: transform 0.25s ease, box-shadow 0.25s ease;
}

/* Same hand-placed scatter as the building cards, gentler angles */
.tool-card:nth-child(3n + 1) { transform: rotate(-0.5deg); }
.tool-card:nth-child(3n + 2) { transform: rotate(0.4deg); }
.tool-card:nth-child(3n) { transform: rotate(-0.25deg); }

.tool-card:hover {
  transform: rotate(0deg) translateY(-4px);
  box-shadow: 0 16px 36px rgba(24, 39, 36, 0.14);
}

.tool-card:hover .preview img {
  transform: scale(1.04);
}

.tool-art {
  display: block;
  width: 100%;
  height: 100%;
}

.tool-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 18px 20px 20px;
  flex-grow: 1;
}

.tool-eyebrow {
  font-family: var(--mono);
  font-size: 11px;
  letter-spacing: 0.02em;
  text-transform: uppercase;
  color: var(--green);
}

.tool-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
}

.live {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 9px;
  border-radius: 999px;
  background: rgba(215, 95, 73, 0.12);
  color: var(--coral);
  font-family: var(--mono);
  font-size: 10px;
  text-transform: uppercase;
}

.live-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--coral);
  animation: livePulse 2.2s ease-out infinite;
}

@keyframes livePulse {
  0% { box-shadow: 0 0 0 0 rgba(215, 95, 73, 0.5); }
  70% { box-shadow: 0 0 0 6px rgba(215, 95, 73, 0); }
  100% { box-shadow: 0 0 0 0 rgba(215, 95, 73, 0); }
}

@media (prefers-reduced-motion: reduce) {
  .live-dot { animation: none; }
}

.tool-card p {
  margin: 0;
  color: var(--muted);
  font-size: 15px;
  line-height: 1.5;
  flex-grow: 1;
}

.tool-card .visit {
  margin-top: 4px;
}

/* Interactive explainers — wide cards, one per row: these are long reads, not
   utilities, so they get room for a real blurb. Stacks on narrow screens. */
.explainer-list {
  display: flex;
  flex-direction: column;
  gap: 20px;
  margin-top: 22px;
}

.explainer-card {
  display: flex;
  align-items: stretch;
  border: 1px solid var(--line);
  background: rgba(255, 253, 248, 0.7);
  text-decoration: none;
  color: var(--ink);
  transition: transform 0.25s ease, box-shadow 0.25s ease;
}

.explainer-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 16px 34px rgba(24, 39, 36, 0.12);
}

/* The captured graphic is portrait; crop it to a landscape band (the running
   counter is the hook) so the card doesn't tower over everything around it. */
.explainer-card .preview {
  flex: 0 0 42%;
  aspect-ratio: 16 / 10;
  border-bottom: 0;
  border-right: 1px solid var(--line);
}

.explainer-card:hover .preview img {
  transform: scale(1.03);
}

.explainer-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: 1 1 auto;
  padding: 22px 24px 20px;
}

.explainer-card h3 {
  margin: 0;
  font-size: 22px;
  line-height: 1.15;
}

.explainer-meta {
  flex-shrink: 0;
  font-family: var(--mono);
  font-size: 11px;
  letter-spacing: 0.02em;
  text-transform: uppercase;
  color: var(--muted);
}

.explainer-card p {
  margin: 0;
  color: var(--muted);
  font-size: 15px;
  line-height: 1.55;
  flex-grow: 1;
}

.explainer-card .visit {
  margin-top: 6px;
}

@media (max-width: 720px) {
  .explainer-card {
    flex-direction: column;
  }
  .explainer-card .preview {
    flex: 0 0 auto;
    aspect-ratio: 16 / 10;
    border-right: 0;
    border-bottom: 1px solid var(--line);
  }
}

/* Writing & talks corkboard */
.pinboard {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
  gap: 40px;
  padding: 40px 44px 48px;
  border: 1px solid var(--line);
  background:
    linear-gradient(90deg, rgba(24, 39, 36, 0.045) 1px, transparent 1px),
    linear-gradient(180deg, rgba(24, 39, 36, 0.045) 1px, transparent 1px),
    rgba(255, 250, 240, 0.94);
  background-size: 26px 26px;
  box-shadow: inset 0 0 60px rgba(24, 39, 36, 0.05);
}

.board-col {
  position: relative;
}

.board-tag {
  display: inline-block;
  margin-bottom: 22px;
  font-family: var(--mono);
  font-size: 11px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--muted);
}

/* Pushpins */
.pin {
  position: absolute;
  top: -9px;
  left: 50%;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  transform: translateX(-50%);
  box-shadow: 0 3px 5px rgba(24, 39, 36, 0.28);
  z-index: 3;
}

.pin::after {
  content: "";
  position: absolute;
  top: 3px;
  left: 4px;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.6);
}

.pin-coral { background: var(--coral); }
.pin-blue { background: var(--blue); }
.pin-green { background: var(--green); }

/* Writing polaroid */
.polaroid {
  position: relative;
  display: block;
  padding: 14px 14px 18px;
  background: #fffdf8;
  text-decoration: none;
  color: var(--ink);
  box-shadow: 0 16px 34px rgba(24, 39, 36, 0.16);
  transform: rotate(-2deg);
  transition: transform 0.25s ease, box-shadow 0.25s ease;
}

.polaroid:hover {
  transform: rotate(0deg) translateY(-4px);
  box-shadow: 0 22px 46px rgba(24, 39, 36, 0.22);
}

.polaroid-photo {
  display: block;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  background: var(--paper-alt);
}

.polaroid-photo img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.polaroid-caption {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 16px 6px 4px;
}

.polaroid-eyebrow {
  font-family: var(--mono);
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.02em;
  color: var(--green);
}

.polaroid-title {
  font-family: var(--serif);
  font-size: 20px;
  line-height: 1.2;
}

.polaroid .visit {
  margin-top: 6px;
}

.board-link {
  display: inline-block;
  margin-top: 22px;
  font-family: var(--mono);
  font-size: 12px;
  text-transform: uppercase;
  color: var(--muted);
  text-decoration: none;
  border-bottom: 1px solid var(--line);
  transition: color 0.2s ease, border-color 0.2s ease;
}

.board-link:hover {
  color: var(--ink);
  border-color: var(--ink);
}

/* Talks sticky notes */
.sticky-stack {
  display: flex;
  flex-direction: column;
  gap: 28px;
  padding-top: 6px;
}

.sticky {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 22px 22px 18px;
  color: var(--ink);
  text-decoration: none;
  box-shadow: 0 12px 26px rgba(24, 39, 36, 0.14);
  transition: transform 0.25s ease, box-shadow 0.25s ease;
}

.sticky-0 {
  background: #fdf3c4;
  transform: rotate(1.6deg);
}

.sticky-1 {
  background: #e7f1fb;
  transform: rotate(-1.4deg);
}

.sticky-link:hover {
  transform: rotate(0deg) translateY(-4px);
  box-shadow: 0 20px 38px rgba(24, 39, 36, 0.2);
}

.sticky-venue {
  font-family: var(--mono);
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.02em;
  color: var(--muted);
}

.sticky-title {
  font-family: var(--serif);
  font-size: 19px;
  line-height: 1.25;
}

.sticky-foot {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-top: 2px;
}

.sticky-foot time {
  font-family: var(--mono);
  font-size: 11px;
  text-transform: uppercase;
  color: var(--muted);
}

/* "Video soon": pushed right so it sits beside the link, not mid-row */
.sticky-pending {
  margin-left: auto;
  font-family: var(--mono);
  font-size: 11px;
  text-transform: uppercase;
  color: var(--muted);
}

.sticky-watch {
  font-family: var(--mono);
  font-size: 11px;
  text-transform: uppercase;
  color: var(--ink);
  border-bottom: 1px solid currentColor;
}

/* Phones: the three kinds of card fold down to a compact form, a thumbnail
   beside the title with the blurb underneath, about half the height of the
   stacked version. The card bodies dissolve (display: contents) so their
   children can sit on the card's own grid. */
@media (max-width: 560px) {
  .building-grid,
  .tools-grid {
    gap: 16px;
  }
  .explainer-list {
    gap: 14px;
  }

  .building-card,
  .tool-card,
  .explainer-card {
    display: grid;
    grid-template-columns: 104px minmax(0, 1fr);
    column-gap: 14px;
    row-gap: 6px;
    align-items: start;
    padding: 14px 16px 16px;
  }

  .building-card .preview,
  .tool-card .preview,
  .explainer-card .preview {
    grid-column: 1;
    grid-row: 1 / span 2;
    flex: none;
    width: 104px;
    aspect-ratio: 16 / 10;
    border: 1px solid var(--line);
  }

  .building-body,
  .tool-body,
  .explainer-body {
    display: contents;
  }

  .tool-eyebrow,
  .building-head,
  .tool-head {
    grid-column: 2;
  }
  /* the name, with its badge tucked underneath instead of pushed to the side */
  .building-head,
  .tool-head {
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
  }
  .building-card h3,
  .tool-card h3,
  .explainer-card h3 {
    font-size: 18px;
    line-height: 1.2;
  }

  .building-card p,
  .tool-card p,
  .explainer-card p {
    grid-column: 1 / -1;
    margin-top: 4px;
    font-size: 14.5px;
    line-height: 1.5;
  }
  .building-card .visit,
  .tool-card .visit,
  .explainer-card .visit {
    grid-column: 1 / -1;
    justify-self: start;
    margin-top: 2px;
  }

  .building-card::before {
    width: 64px;
    height: 20px;
  }

  /* Tapped open: the picture takes the full width, the words move below it */
  .is-open .preview {
    grid-column: 1 / -1;
    grid-row: 1;
    width: 100%;
    animation: previewOpen 0.26s ease-out;
  }
  .is-open .tool-eyebrow,
  .is-open .building-head,
  .is-open .tool-head {
    grid-column: 1 / -1;
  }
  .is-open .building-head,
  .is-open .tool-head {
    flex-direction: row;
    align-items: baseline;
    margin-top: 4px;
  }
  .is-open .visit {
    position: relative;
    color: var(--green);
  }
  /* a finger-sized target around the one link that leaves the page */
  .is-open .visit::after {
    content: "";
    position: absolute;
    inset: -14px -18px;
  }
  /* a small cross on the picture: tap to fold the card back down */
  .is-open .preview {
    position: relative;
  }
  .is-open .preview::after {
    content: "×";
    position: absolute;
    top: 6px;
    right: 6px;
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    background: rgba(255, 253, 248, 0.9);
    box-shadow: 0 1px 3px rgba(24, 39, 36, 0.2);
    color: var(--ink);
    font-family: var(--sans);
    font-size: 15px;
    line-height: 1;
  }
}

@keyframes previewOpen {
  from {
    opacity: 0.5;
    transform: scale(0.97);
  }
}

@media (prefers-reduced-motion: reduce) {
  .is-open .preview {
    animation: none;
  }
}

@media (max-width: 860px) {
  .pinboard {
    grid-template-columns: 1fr;
    gap: 44px;
    padding: 32px 24px 40px;
  }
}

</style>
