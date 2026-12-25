# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Vatsal Mehra's personal portfolio website: a single-page site built with Vue 3, Vite, and no router. Section order: hero → timeline → work → reading → practice → archive → formative → connect. (A Notes section existed earlier and was removed.)

## Commands

- `npm run dev` — start dev server (Vite). **Port 5173 is usually occupied by the user's Algoma Library app**, so start this one explicitly: `npm run dev -- --port 5273 --strictPort`
- `npm run build` — production build to `dist/`
- `npm run preview` — preview production build locally

No test runner, linter, or formatter is configured.

Remote is `origin` → `github.com/rdbcasillas/personal-website`. The user says "commit and push" when he wants work shipped; don't push unasked.

## Writing rules (these matter more than the code)

1. **No em-dashes anywhere in visible copy.** The user dislikes them. Restructure the sentence with commas, colons, or parentheses rather than swapping in a hyphen. This applies to component copy, `timeline.json`, and alt text.
2. **No stale relative dates** ("a few days ago", "last month"). Either give an absolute date or drop the time reference. Anything that ages badly will be flagged.
3. **Career and biography facts must come from the user's own data** (his words, or `/Users/vats/Programming/Resume/config.toml`). Never invent bullets, dates, or accomplishments.
4. He iterates hard on copy and has a precise ear. Expect several rounds; when he rejects a word, he usually means that exact word ("indignant", "circled for years"), so change the word rather than rewriting the paragraph.

## Architecture

**App.vue** is a thin shell that composes section components and wires up cross-component communication (e.g., "Open timeline" in the nav/hero triggers `TimelineSection.open()` via a template ref).

**Section components** (`src/components/`): TopBar, HeroSection, TimelineSection (+ RadialTimeline), WorkSection, ReadingSection, PracticeSection, ArchiveSection, LineageSection, ConnectSection. Each owns its markup, logic, and scoped styles. Global styles (CSS variables, resets, typography) live in `src/styles.css`.

**`useBoardReveal(sectionRef, selectors)`** (`src/composables/`) — the shared scroll-reveal. Pass the section's template ref plus an array of CSS selectors; an IntersectionObserver fires a one-time GSAP stagger over them. **Any new card type must be registered here or it will not animate in.**

**HeroSection.vue** — a "field-board" pinboard with no frame (everything is pinned straight onto the page): a portrait polaroid, printed as a green duotone with a handwritten caption, plus three notes on three different papers (current questions on a ruled index card, mode on a torn typed slip, looking for on a kraft tag), connected by SVG string. Each paper's sheet is drawn on `::before` so it can be clipped to shape without clipping the pushpin. **Thread ends are computed from `offsetLeft/offsetTop`, never `getBoundingClientRect`**: the papers are rotated and swaying, so their bounding rect drifts several px from the pin, and the pin is the rotation pivot so its layout position is the true one. The ResizeObserver watches each paper as well as the board, because the two lower notes are bottom-anchored and their pins move when the text reflows. Two of the cards open a full-screen note overlay (`notes` object, `openNoteFor()`); the note bodies are HTML strings rendered with `v-html`. In-note anchors like `#connect` are intercepted by `onNoteBodyClick` so the overlay closes before the page scrolls (otherwise the body scroll-lock strands the reader).

**WorkSection.vue** — four blocks of current work, in order: (1) *Tending* — flagship active projects with live screenshots (`building`); (2) *Little tools* — small apps in daily use (`tools`); Red X and The Canvas have no public screenshot, so their previews are hand-built SVG (`redXArt`, `canvasArt`) rendered via `v-html`, and cards may set `cta` to override the default "Visit ↗" label; (3) *Interactive explainers* — long-form scrollytelling pieces as wide cards (`explainers`), expected to grow; (4) *Writing & talks* — a corkboard (`.pinboard`) with the Substack as a pinned polaroid and talks as sticky notes. All data lives in arrays at the top of the file.

**ArchiveSection.vue** — past work (`id="archive"`), split out of WorkSection so it sits below Reading and Practice: the user wanted what is from his past to come after what he is doing now. Two blocks: *Projects* — a compact grid of past/side projects as index cards (`moreProjects`); *Publications* — papers on a ruled-paper sheet with a DNA-helix strand measured from the real rows (`publications`, `buildHelix`). It has no nav link.

**ReadingSection.vue** — "Currently reading": books on the go, each a standing cover plus a note on why it's open. Hand-maintained `reading` array; links out to the Algoma library.

**PracticeSection.vue** — Circling and meditation (`id="practice"`, in the nav). The copy is the user's own wording, lightly cleaned; he chose not to mention his Circling certificate. Beside the text is a canvas drawing of seven stick figures sitting in a circle. The figures never move (he rejected breathing, leaning and anything that read as fidgeting); only a fine dashed line per person drifts between the others, and hovering or tapping someone turns every line toward them. The canvas is filled white and set to `mix-blend-mode: multiply`, so white head fills hide the lines behind them while the page shows through. It animates only while in view and draws one still frame under reduced motion.

**The site's pen** — one stick-figure hand runs through the page. `src/sketch/figures.js` holds fixed poses as SVG path data (hips at the origin, floor at y = 7, same proportions as the Practice canvas). `src/sketch/rig.js` is the jointed version for drawings that move: `rig(joints)` builds a figure from hip, neck, head, hands, knees and feet and bows the elbows itself, and `at(t, keys)` eases between `[time, value]` keys (numbers, points or objects of them). `InkSketch.vue` draws one short scene per section (`scene="timeline|work|reading|archive|formative|connect"`): each scene is a `frame(t)` function returning a list of items (ink, solid shapes, coloured bands, dashed threads with a `reveal`, dots, figures) plus a `length` in seconds. A scene plays when it is well inside the window and rests on its last frame; it never loops, but it replays on hover or tap, and once it has left the window completely it is wound back and plays again the next time it is scrolled to; under reduced motion only the last frame is shown. It sits on the section's top rule: it lives in a zero-height wrapper lifted above the rule, so it takes no layout space; put it as the first child of the `<section>`. The same wrapper carries the section's small green label (`label="Reading"`), standing on the rule at the left, so the rule reads as the start of the section with the label and the drawing both on it; the user felt a drawing alone above the rule looked like the tail of the section before. The sections no longer have a `.kicker` paragraph under the rule. Practice passes only a `label` (no scene; its drawing is the circle). `main`'s gap (124px, 108px on phones) leaves air above the strip, and `main > section[id]` has a `scroll-margin-top` so a nav link lands with the strip visible under the sticky bar. The drawing itself is decorative (`aria-hidden`). The scenes: drawing a four-colour spiral with a pencil, echoing the chart below (timeline; he rejected a plain walk), hammering at a bench (work; he asked for carpentry, after pinned notes and stacked blocks), taking a book off a pile, opening it to face us and turning a page (reading; the first, side-on version had a book too small to read as one), opening a box and taking out a card (archive), a small seated figure who takes in a coloured dot from each of three standing figures and grows a step each time (formative; the user's framing is that these people did not make or build him, he absorbed their teaching and grew, so do not draw them constructing him), a paper plane caught and read (connect). One more scene, `writing`, is not a section header: it stands on the rule of the *Writing & talks* block label inside Work (`class="on-block-rule"` sets `--perch-lift: 19px` for the label's margin and rule) and shows a figure on a chair at a table who opens a diary and writes three lines in blue (the user asked for exactly that). The user asked for these to be animated; the Practice circle's figures stay still by his choice.

**SitMinute.vue** — the "Sit for a minute" link under the Meditation entry. It opens a full-screen quiet view (teleported to `body`, the rest of the page set `inert`): one seated figure, a 6-second instruction, then 60 seconds. The visitor clicks, taps or presses space each time they catch a thought; nothing else is tracked (an earlier version counted mouse movement, which the user rejected: the point is thoughts, not hands). The minute's line is hidden while sitting, because he felt people would watch it instead of the breath, and appears at the end with a mark per thought and the count. Nothing is stored. Escape or End closes it and returns focus to the link. To test it without waiting, drive the clock with Playwright's `page.clock`.

**LineageSection.vue** — the *Formative* section (`id="formative"`; the filename predates the rename, don't read anything into it). People, communities, and works that shaped him, as ruled catalogue cards. Each entry picks one portrait mode: `cover` (a book/album sleeve shown as an object), `emblem` (a site logo), or neither (a monogram tile for people with no photo). Entries with a `url` render as `<a>` via `<component :is>`; entries without stay `<article>` and get no hover lift.

**Timeline has two views (user-togglable Spiral/List):**
- **RadialTimeline.vue** — a spiral chart rendered as SVG, default on ALL screen sizes. A custom continuous spiral-path generator (Archimedean: radius grows with angle over `turns` winds) draws ONE connected strand, colored by lane segment. Markers sit at each entry's start year; labels ride the arc via `<textPath>` (curved) or fall back to leader lines. Supports toggling between two lane schemes ("By domain" / "By mode of work"). Entries with `details` show a "+ the full story" disclosure in the index card; clicking outside the card closes it. **No D3** — all geometry is hand-rolled math.
- **Vertical list** — card-based view embedded directly in TimelineSection.vue, reachable via the Spiral/List toggle; mirrors the details disclosure.

**Timeline data** (`src/data/timeline.json`, imported through `src/data/timeline.js`): the chart has no stored end year. An entry that is still running has `"end": null`, and `timeline.js` fills in today's date at load and ends the chart there, so both views must import the `.js` wrapper, never the JSON directly. As of December 2026 the ongoing entries are Rational Resilience (the user's main activity; its details are taken from his own wording on rationalresilience.org) and Portal (which he describes as winding down, with no end date yet). Each entry has dual lane assignments (`lanes.where` and `lanes.how`), an `icon` field (null, reserved for future project icons), and an optional `label` override (when present, RadialTimeline shows it on the arc instead of the auto-chosen role/org — e.g. the 2-year Bioinformatician stint is labelled "Marquette University"). By default `displayLabel()` shows the role when an org repeats, else the org. See `src/data/README.md` for the decimal-year encoding.

## Key libraries

- **GSAP** — scroll/reveal animations when the timeline scrolls into view (IntersectionObserver triggers a one-time stagger on `.radial-wrap` / `.tl-card`).
- **Playwright** — dev-only: `scripts/audit-site.mjs` (multi-viewport audit) and `scripts/capture-*.mjs` (preview screenshots into `src/assets/previews/`). Self-verification screenshots are fine; only regenerate the committed preview assets on explicit request. **Scripts must live in the project directory** — a script in `/tmp` or the scratchpad fails with `ERR_MODULE_NOT_FOUND: playwright`.
  - `capture-previews.mjs` shoots the *Tending* cards' site screenshots; it takes the same filename-substring filter (`node scripts/capture-previews.mjs epistemic`).
  - `capture-resilience-animation.mjs` records the Rational Resilience card's preview: that site's hero sketch drawing itself, as a poster WebP plus a ~50 KB silent MP4 (needs `ffmpeg`). It pauses the page's CSS animations and steps them frame by frame instead of screen-recording. In WorkSection a *Tending* entry with a `video` plays once when the card is in view, rests on the last frame, replays on hover, and shows only the poster under reduced motion.
  - `capture-explainers.mjs` scrolls each explainer to its signature graphic before shooting (these pages are mostly whitespace at the top) and hides the source site's narration cards, which otherwise sit over the figure. Pass a filename substring (`node scripts/capture-explainers.mjs erased`) to shoot one piece without re-shooting the committed previews of the others.
- **Latest essay card** — the Writing polaroid reads `src/data/substack-latest.json` and shows that post's cover (`substack-latest.webp`). Both come from `node scripts/capture-substack.mjs && node scripts/optimize-images.mjs`, which reads the public Substack feed (no Playwright), skips the monthly link roundups, and takes an optional post slug to pin a specific essay. It is run by hand so the pick gets reviewed before it ships.
- **Social card** — `scripts/make-og.mjs` renders `public/og.jpg` (2400×1260, the 1.91:1 ratio the platforms want) by screenshotting an HTML card built from the site's own design tokens. Its source photo is `scripts/assets/og-portrait.jpg`, deliberately outside `src/assets` so it stays out of the Vite pipeline and re-running never eats its own input. Re-run after changing the hero copy so the card and the page agree. The photo was taken in Delhi in 2025 (the user confirmed it; the original EXIF said 2025-12-13), and the polaroid caption says so.
- **Image pipeline** — every asset in `src/assets` is **WebP**, sized to roughly 2× its largest on-screen rendering. `scripts/optimize-images.mjs` enforces this: it resizes with `cwebp` (needs `brew install webp`), strips EXIF, and deletes the oversized original. **After adding any new image, add its target width to that script's `TARGETS` map and re-run it**, or it falls through to a 900px default. Originals were 2.15 MB of full-resolution JPEG for images displayed at a few hundred pixels; the pipeline brought that to 405 KB.

## Design system

CSS custom properties defined in `:root` in `styles.css`: `--bg`, `--ink`, `--muted`, `--line`, `--green`, `--blue`, `--coral`, `--yellow`, `--paper`, `--paper-alt`. Font stacks: `--serif` (Georgia), `--sans` (Avenir Next), `--mono` (SFMono). The visual style is a paper/pinboard aesthetic with subtle grain overlay and grid background.

## Lane color mapping

Lane colors are defined in both RadialTimeline.vue and TimelineSection.vue and must stay in sync:
- Education / Learning: blue (#2c6f93)
- Research & Visualization / Building: green (#0f7b66)
- Product & Industry / Leading: coral (#d75f49)
- Pedagogy & Community / Teaching: yellow (#e2b84b)

## Responsive breakpoints

- **Building cards** (`.building-grid`) use `auto-fit, minmax(min(100%, 260px), 1fr)` to flow 3 → 2 → 1 columns by available width (avoids a giant full-width card on tablets).
- **Timeline at ≤640px (phone)**: the spiral now renders on phones too (reactive `isPhone` via `matchMedia` in RadialTimeline.vue drives a cropped viewBox, bigger fonts, and `shortLabel` abbreviations from timeline.json: BCW/MCW/MU/Marquette/OneCell). A Spiral/List toggle offers the vertical-card fallback; a "tap any dot" hint sits above the chart until first interaction.
- **TopBar at ≤680px**: stacks and centers (logo above a centered nav row).
- **Work cards at ≤560px (phones)**: the Tending, Little tools and explainer cards switch to a compact form, a 104px thumbnail beside the title with the blurb underneath, roughly half the stacked height (the user asked for less scrolling on phone). The card bodies use `display: contents` so their children sit on the card's own grid. On these compact cards a tap opens the card (`openCard`, class `is-open`: the picture grows to full width); once open, only its "Visit" link goes to the site, and a tap anywhere else on it (the picture shows a small cross) closes it again; opening one closes the other. Wider screens keep one click straight to the site.
- **Explainer cards at ≤720px**: flip from preview-left/text-right to stacked, and the preview switches from a side panel to a 16:10 band.

## Gotcha: percentage heights inside `aspect-ratio` boxes

`.portrait` in LineageSection sets `aspect-ratio: 16/10` with no explicit height. A child image with `height: 100%` or `max-height: 100%` **does not resolve against it** — it silently falls back to the intrinsic size and overflows, which `overflow: hidden` then crops. This shipped as a bug that clipped the Selfish Gene cover for weeks. The fix used by `.portrait.is-cover`: position the image absolutely (`top/left/right` + `height: calc(100% - 32px)` + `margin: 0 auto`), because the containing block of an absolutely positioned element always has a definite height. Note that `margin: 0 auto` centers a replaced element **only** when it is absolutely positioned with both `left` and `right` set; on a static `<img>` it does nothing.

## Sourcing images from the web

Several sections need images the user doesn't have on disk (book covers, album art, portraits of people he's never met). What works:

- **Book/album covers**: Open Library `search.json` then `covers.openlibrary.org/b/isbn/<isbn>-L.jpg`; iTunes lookup (`itunes.apple.com/lookup?id=<id>`) returns `artworkUrl100`, and swapping `100x100bb.jpg` for `1200x1200bb.jpg` gives full resolution. Google Books rate-limits (429) quickly, so prefer the others.
- **Talk stills**: YouTube thumbnails at `img.youtube.com/vi/<id>/maxresdefault.jpg`, falling back to `sddefault`/`hqdefault`.
- **Always Read the downloaded file before wiring it in.** A search once returned a photo of a bald eagle for Daniel Schmachtenberger, and a Spanish-edition cover for *Metaphors We Live By*. Verify the edition and the person visually, every time.

## Deferred threads

Raised and not yet done; the user will initiate:

1. **Project icons** on the radial timeline — `icon` field in `timeline.json`, still `null` on every entry.
2. **Real logos** for the *Tending* cards and the archive grid.
3. **Favicon PNG fallback** — only `favicon.svg` exists (the VM circle). The NEET explainer's own missing `og:image` was flagged to the user as a separate fix on that site.
4. **Substack "latest essay"** still needs a manual refresh after each new essay (one command, see `capture-substack.mjs` above); nothing checks the feed on its own.
5. **Connect section** expansion; the user's "ambitious ideas" conversation. (The hero photo was dealt with by the duotone treatment. Its caption uses system handwriting fonts, so it varies by platform; an SVG or webfont would make it consistent.)
6. **A template or skill for building explorable explanations** — the user's active interest. Worth keeping two templates apart: the *scrollytelling* system (sticky figure, step-driven stages, glossary insets, numbered sources, a dated "where it stands" box) versus a true *explorable explanation*, which needs a model the reader can manipulate.

## Notes on the explainer critique (July 2026)

The user asked for a review of neetleaks.netlify.app and may act on it. Findings, so they aren't re-derived: the piece is strong editorially (the "Promised 2024 → Happened 2026" paired rows, the Coda reusing the Act I dot field, explicit uncertainty captions) but it is **scrollytelling, not an explorable explanation** — across ~32,000px there is exactly one real interaction plus map hovers. Concrete defects: step cards overlap the figures at 1440px and render *on top of* the dot field on mobile; the stated "15 to 20 minutes" is really ~25 (5,476 words); the Court-decision widget ignores which option the reader picked; fonts are 400KB of a 792KB page; no `og:image`.
