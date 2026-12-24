<script setup>
import SitMinute from "./SitMinute.vue";
// Practice: the embodiment side (Circling, meditation). Copy in [brackets]
// is placeholder awaiting the user's own words.
//
// The figure is seven people sitting in a circle, drawn as ink stick figures.
// They sit in different ways and they do not move: the user asked for
// everyone to be sitting calmly and quietly. The only thing that shifts is
// the fine dashed line from each person, which shows where their attention
// is. Attention drifts from person to person, and every so often the whole
// circle turns toward one of them, which is what a Circling session does.
// Pointing at (or tapping) someone turns the circle toward them.
import { ref, onMounted, onBeforeUnmount } from "vue";

const figureRef = ref(null);
const canvasRef = ref(null);

const reduced =
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const INK = "#182724";

// One person per seat, clockwise from the top: how they sit, and the colour
// of their line (the board's --green/--blue/--coral/--yellow). The side-on
// poses (kneel, back, long, hug) go on the left and right, where they can face in.
const SEATS = [
  { pose: "cushion", color: "15, 123, 102" },
  { pose: "kneel", color: "44, 111, 147" },
  { pose: "back", color: "215, 95, 73" },
  { pose: "crossed", color: "196, 150, 40" },
  { pose: "long", color: "15, 123, 102" },
  { pose: "hug", color: "215, 95, 73" },
  { pose: "lap", color: "44, 111, 147" },
];
const N = SEATS.length;

// Where the head sits in each pose, relative to the hips (x is multiplied by
// the way the person faces for the side-on poses).
const HEADS = {
  crossed: [0, -30],
  lap: [0, -30],
  cushion: [0, -33],
  long: [0, -27],
  kneel: [0, -30],
  back: [-8.5, -25],
  hug: [-1, -24],
};
const SIDE_ON = new Set(["kneel", "back", "hug", "long"]);

let ctx = null;
let W = 0;
let H = 0;
let people = [];
let held = -1; // the person everyone is attending to, or -1
let clock = 5;
let raf = 0;
let last = 0;
const pointer = { x: -999, y: -999, active: false };

const rand = (a, b) => b + Math.random() * (a - b);

function pickOther(i) {
  let j = i;
  while (j === i) j = (Math.random() * N) | 0;
  return j;
}

function build() {
  const box = figureRef.value;
  const canvas = canvasRef.value;
  if (!box || !canvas) return;
  W = box.clientWidth;
  H = box.clientHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // A ring on the floor seen from a low angle: the people at the back are
  // drawn a little smaller than the ones in front. (x, y) is where each sits.
  const cx = W / 2;
  const cy = H / 2 + 20;
  const rx = W / 2 - 48;
  const ry = H / 2 - 66;
  people = SEATS.map((seat, i) => {
    const a = -Math.PI / 2 + (i / N) * Math.PI * 2 + 0.22;
    const x = cx + Math.cos(a) * rx;
    const y = cy + Math.sin(a) * ry;
    const scale = 0.84 + 0.34 * ((y - (cy - ry)) / (2 * ry));
    const face = x < cx ? 1 : -1; // which way the middle of the circle is
    const [hx, hy] = HEADS[seat.pose];
    return {
      ...seat,
      x,
      y,
      scale,
      face,
      head: { x: x + hx * (SIDE_ON.has(seat.pose) ? face : 1) * scale, y: y + hy * scale },
      to: pickOther(i),
      gx: cx,
      gy: cy - 30,
      next: rand(5, 1.5),
      // a fixed hand-drawn wobble, different for each person
      wob: Array.from({ length: 6 }, () => rand(1.4, -1.4)),
    };
  });
  held = -1;
  clock = 5;

  if (reduced) {
    // one still frame: the circle already turned toward one person
    held = 3;
    people.forEach((p, i) => {
      const tgt = people[i === held ? i : held].head;
      p.gx = tgt.x;
      p.gy = tgt.y;
    });
    draw();
  }
}

// Who is under this point (measured from the chest), or -1.
function personAt(x, y) {
  let hit = -1;
  people.forEach((p, i) => {
    if (Math.hypot(p.x - x, p.y - 16 * p.scale - y) < 36) hit = i;
  });
  return hit;
}

function step(dt) {
  const hovered = pointer.active ? personAt(pointer.x, pointer.y) : -1;
  clock -= dt;
  if (hovered >= 0) {
    held = hovered;
    clock = 3.5;
  } else if (clock <= 0) {
    if (held >= 0) {
      held = -1;
      clock = rand(13, 8);
    } else {
      held = (Math.random() * N) | 0;
      clock = rand(9, 7);
    }
  }

  people.forEach((p, i) => {
    p.next -= dt;
    if (p.next <= 0) {
      p.to = pickOther(i);
      p.next = rand(9, 4.5);
    }
    const tgt = people[held >= 0 ? held : p.to].head;
    const k = 1 - Math.exp(-dt * 0.85); // unhurried
    p.gx += (tgt.x - p.gx) * k;
    p.gy += (tgt.y - p.gy) * k;
    // how settled this person's attention is: 1 resting on someone, 0 in transit
    p.rest = 1 - Math.min(1, Math.hypot(tgt.x - p.gx, tgt.y - p.gy) / 70);
  });
}

// The line of someone's attention: fine, dashed, and fainter while it moves.
function drawLine(p, i) {
  if (i === held) return;
  const dx = p.gx - p.head.x;
  const dy = p.gy - p.head.y;
  const len = Math.hypot(dx, dy);
  if (len < 44) return;
  const sx = p.head.x + (dx / len) * 11 * p.scale;
  const sy = p.head.y + (dy / len) * 11 * p.scale;
  const stop = (len - 15) / len;
  const ex = p.head.x + dx * stop;
  const ey = p.head.y + dy * stop;
  const alpha = 0.26 + 0.34 * (p.rest ?? 1);
  ctx.strokeStyle = `rgba(${p.color}, ${alpha})`;
  ctx.lineWidth = 1.15;
  ctx.setLineDash([2.5, 4.5]);
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.quadraticCurveTo((sx + ex) / 2, (sy + ey) / 2 + len * 0.05, ex, ey);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(ex, ey, 1.7, 0, 6.283);
  ctx.fillStyle = `rgba(${p.color}, ${alpha + 0.15})`;
  ctx.fill();
}

// A seated stick figure. Drawn the same every frame: nobody fidgets.
function drawPerson(p) {
  const [a, b, c, d, e, f] = p.wob;
  const face = p.face;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(p.scale, p.scale);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.9;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();

  const crossedLegs = () => {
    ctx.moveTo(0, 0);
    ctx.lineTo(-15 + a, 4 + b * 0.4);
    ctx.lineTo(5, 7);
    ctx.moveTo(0, 0);
    ctx.lineTo(15 + c, 4 + d * 0.4);
    ctx.lineTo(-5, 7);
  };
  const spine = (y0 = 0) => {
    ctx.moveTo(0, y0);
    ctx.quadraticCurveTo(e * 0.6, y0 - 12, 0, y0 - 22);
  };
  const handsOnKnees = (y0 = 0) => {
    ctx.moveTo(0, y0 - 19);
    ctx.quadraticCurveTo(-10 + f, y0 - 11, -12 + a, y0 + 1);
    ctx.moveTo(0, y0 - 19);
    ctx.quadraticCurveTo(10 - f, y0 - 11, 12 + c, y0 + 1);
  };

  switch (p.pose) {
    case "crossed": // cross-legged, hands on knees
      crossedLegs();
      spine();
      handsOnKnees();
      break;
    case "lap": // cross-legged, hands together in the lap
      crossedLegs();
      spine();
      ctx.moveTo(0, -19);
      ctx.quadraticCurveTo(-12 + f, -10, -2, -3);
      ctx.moveTo(0, -19);
      ctx.quadraticCurveTo(12 - f, -10, 2, -3);
      break;
    case "cushion": // cross-legged on a cushion
      ctx.save();
      ctx.translate(0, -3);
      crossedLegs();
      spine();
      handsOnKnees();
      ctx.restore();
      ctx.moveTo(-14, 7);
      ctx.bezierCurveTo(-13, 3, 13, 3, 14, 7);
      ctx.bezierCurveTo(13, 11, -13, 11, -14, 7);
      break;
    case "long": // side-on, legs out in front, sitting upright, hands on the thighs
      ctx.moveTo(0, 3);
      ctx.quadraticCurveTo(face * 11, 0.5 + b * 0.3, face * 23, 4.5);
      ctx.lineTo(face * 24.5, 0.5);
      ctx.moveTo(0, 3);
      ctx.quadraticCurveTo(-face * 1.5 + e * 0.4, -9, 0, -19);
      ctx.moveTo(0, -16);
      ctx.quadraticCurveTo(face * 3 + f * 0.4, -7, face * 10, 0);
      break;
    case "kneel": // sitting back on the heels, hands on the thighs
      ctx.moveTo(0, -1);
      ctx.lineTo(face * 13 + a * 0.5, 4);
      ctx.lineTo(-face * 5, 6.5);
      spine(-1);
      ctx.moveTo(0, -20);
      ctx.quadraticCurveTo(face * 8 + f * 0.5, -11, face * 8, 1);
      break;
    case "back": // legs out in front, leaning back on the hands
      ctx.moveTo(0, 3);
      ctx.quadraticCurveTo(face * 12, -1 + b * 0.4, face * 24, 5);
      ctx.lineTo(face * 25.5, 1);
      ctx.moveTo(0, 3);
      ctx.quadraticCurveTo(-face * 2 + e * 0.5, -8, -face * 7, -17);
      ctx.moveTo(-face * 6.5, -15);
      ctx.quadraticCurveTo(-face * 13 + f * 0.5, -6, -face * 14, 5);
      break;
    case "hug": // knees drawn up, arms around the shins
      ctx.moveTo(-face * 6, 6);
      ctx.lineTo(face * 6 + a * 0.5, -8);
      ctx.lineTo(face * 12, 6);
      ctx.moveTo(-face * 6, 6);
      ctx.quadraticCurveTo(-face * 8 + e * 0.5, -5, -face * 2, -15);
      ctx.moveTo(-face * 2.5, -13);
      ctx.quadraticCurveTo(face * 5, -14 + f * 0.4, face * 9.5, -1);
      break;
  }
  ctx.stroke();
  ctx.restore();

  // head. White, because the canvas multiplies onto the page: white shows
  // the paper and hides any line passing behind.
  ctx.beginPath();
  ctx.ellipse(p.head.x, p.head.y, 7 * p.scale, 7.5 * p.scale, e * 0.2, 0, 6.283);
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.lineWidth = 1.9 * p.scale;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

function draw() {
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, W, H);
  ctx.lineCap = "round";
  people.forEach(drawLine);
  // people, back row first so the ones in front overlap them
  [...people].sort((p, q) => p.y - q.y).forEach(drawPerson);
}

function frame(t) {
  const dt = Math.min(0.05, (t - last) / 1000 || 0);
  last = t;
  step(dt);
  draw();
  raf = requestAnimationFrame(frame);
}

function start() {
  if (reduced || raf || !ctx) return;
  last = performance.now();
  raf = requestAnimationFrame(frame);
}

function stop() {
  cancelAnimationFrame(raf);
  raf = 0;
}

function onPointer(e) {
  const r = figureRef.value.getBoundingClientRect();
  pointer.x = e.clientX - r.left;
  pointer.y = e.clientY - r.top;
  if (e.pointerType === "touch") {
    // A tap is down and gone again before the next frame, so act on it here
    // instead of waiting for step() to notice a hover.
    pointer.active = false;
    if (e.type === "pointerdown") {
      const hit = personAt(pointer.x, pointer.y);
      if (hit >= 0) {
        held = hit;
        clock = 6;
      }
    }
    return;
  }
  pointer.active = true;
}

function onPointerEnd() {
  pointer.active = false;
}

let viewObserver = null;
let sizeObserver = null;

onMounted(() => {
  build();
  if (typeof ResizeObserver !== "undefined") {
    let width = W;
    sizeObserver = new ResizeObserver(() => {
      if (figureRef.value && figureRef.value.clientWidth !== width) {
        width = figureRef.value.clientWidth;
        build();
      }
    });
    sizeObserver.observe(figureRef.value);
  }
  if (typeof IntersectionObserver !== "undefined") {
    // only animate while it is on screen
    viewObserver = new IntersectionObserver(
      ([entry]) => (entry.isIntersecting ? start() : stop()),
      { threshold: 0.05 }
    );
    viewObserver.observe(figureRef.value);
  } else {
    start();
  }
});

onBeforeUnmount(() => {
  stop();
  viewObserver?.disconnect();
  sizeObserver?.disconnect();
});
</script>

<template>
  <section class="practice-section" id="practice">
    <div class="practice-layout">
      <div class="section-intro">
        <p class="kicker">Practice</p>
        <h2>Finding space to relate to myself and others differently.</h2>
      </div>

      <figure class="practice-figure">
        <div
          class="circle-board"
          ref="figureRef"
          @pointermove="onPointer"
          @pointerdown="onPointer"
          @pointerleave="onPointerEnd"
          @pointercancel="onPointerEnd"
        >
          <canvas
            ref="canvasRef"
            role="img"
            aria-label="Seven stick figures sitting quietly in a circle, each in a different way. A fine dashed line from each shows where their attention is; the lines drift between people, then all turn toward one of them."
          ></canvas>
        </div>
        <figcaption>
          <span class="scene">
            Authentic relating practices, like Circling, let me connect with
            others in a deeper and unique way.
          </span>
          <span class="if-hover">Hover over</span><span class="if-touch">Tap</span>
          someone and the circle turns toward them.
        </figcaption>
      </figure>

      <div class="practice-entries">
        <article>
          <h3>Circling</h3>
          <p>
            For me, Circling is a practice that allows for deeper connection
            with others. It is a kind of interpersonal meditation that helps me
            discover hard-to-see facets of myself and others through a
            seemingly strange encounter. Meaningful moments just emerge in the
            shared silence or in moments of vulnerability, and unexpected
            discoveries about ourselves happen through others.
          </p>
          <p>
            I practiced a lot of Circling with
            <a href="https://www.transformationalconnection.com" target="_blank" rel="noopener">Transformational Connection</a>
            (previously Circling Europe) over the course of six months, and I
            have facilitated many circles since.
          </p>
        </article>
        <article>
          <h3>Meditation</h3>
          <p>
            I have a regular meditation practice with a few friends. It helps
            me ground in the morning and sets the tone for the day. Observing
            the mind and paying attention to the breath for an extended period
            of time: that's the practice for now. The seemingly simplest of
            tasks is the hardest to do.
          </p>
          <SitMinute />
        </article>
      </div>
    </div>
  </section>
</template>

<style scoped>
.practice-section {
  padding-top: 16px;
  border-top: 1px solid var(--line);
}

/* Words on the left, the circle beside them. The figure spans both text
   rows, so it adds no height of its own on a wide screen. */
.practice-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(320px, 440px);
  grid-template-areas:
    "intro figure"
    "entries figure";
  column-gap: 72px;
  align-items: start;
}

.section-intro {
  grid-area: intro;
  max-width: 620px;
}

.kicker {
  margin: 0 0 18px;
  font-family: var(--mono);
  font-size: 12px;
  text-transform: uppercase;
  color: var(--green);
}


.practice-figure {
  grid-area: figure;
  margin: 30px 0 0;
}

/* No frame and no fill: the people are drawn straight onto the page. */
.circle-board {
  position: relative;
  aspect-ratio: 44 / 37;
  touch-action: pan-y;
}

/* The canvas is painted on white and multiplied onto the page, so the ink
   and the fine lines sit on the paper and the grid shows through. */
.circle-board canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  mix-blend-mode: multiply;
}

.practice-figure figcaption {
  margin: 4px auto 0;
  font-size: 13px;
  line-height: 1.5;
  text-align: center;
  color: var(--muted);
  opacity: 0.72;
}
.practice-figure .scene {
  display: block;
  max-width: 44ch;
  margin: 0 auto 4px;
  text-wrap: balance;
}
.practice-figure .if-touch {
  display: none;
}
@media (hover: none) {
  .practice-figure .if-hover {
    display: none;
  }
  .practice-figure .if-touch {
    display: inline;
  }
}

.practice-entries {
  grid-area: entries;
  display: grid;
  gap: 34px;
  max-width: 560px;
  margin-top: 44px;
}

.practice-entries h3 {
  margin-bottom: 10px;
}

.practice-entries p {
  margin: 0;
  font-size: 16px;
  line-height: 1.65;
  color: var(--muted);
}
.practice-entries p + p {
  margin-top: 12px;
}
.practice-entries a {
  color: var(--ink);
  text-decoration: underline;
  text-decoration-color: var(--green);
  text-decoration-thickness: 1px;
  text-underline-offset: 3px;
}
.practice-entries a:hover {
  color: var(--green);
}

@media (max-width: 860px) {
  .practice-layout {
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas:
      "intro"
      "figure"
      "entries";
  }

  .practice-figure {
    width: min(100%, 420px);
    margin: 30px auto 0;
  }

  .practice-entries {
    margin-top: 38px;
  }
}
</style>
