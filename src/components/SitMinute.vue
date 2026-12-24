<script setup>
// "Sit for a minute": a link that quiets the page to one seated figure for
// sixty seconds. The visitor stays with the breath and taps (or clicks, or
// presses space) each time they catch a thought pulling them away. Nothing is
// shown while they sit; at the end the minute appears as a line with a mark
// for each thought caught. Nothing is stored.
import { ref, computed, onBeforeUnmount, nextTick } from "vue";
import { figure } from "../sketch/figures.js";

const MINUTE = 60; // seconds of sitting
const SETTLE = 6; // seconds to read the instruction and get comfortable
const TRACK = 520; // length of the line, in drawing units

const open = ref(false);
const phase = ref("settle"); // settle | sitting | done
const marks = ref([]); // where in the minute (0..1) each thought was caught
const nudged = ref(false); // true for a moment after each one
const hintGone = ref(false);
const dialogRef = ref(null);
const triggerRef = ref(null);

const sitter = figure("cushion", { x: 60, y: 62, scale: 1.45 });
// Attention turned inward: from the head, round and down to the belly.
const inward = "M71,13 C92,12 96,44 68,50";

let raf = 0;
let startedAt = 0;
let lastMark = -Infinity;
let nudgeTimer = 0;
let hintTimer = 0;
const inerted = [];

const summary = computed(() => {
  const n = marks.value.length;
  if (n === 0) return "One minute, and no thoughts caught.";
  return `You caught ${n === 1 ? "one thought" : `${n} thoughts`} in one minute.`;
});

function tick(now) {
  const elapsed = (now - startedAt) / 1000;
  if (phase.value === "settle" && elapsed >= SETTLE) {
    phase.value = "sitting";
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => (hintGone.value = true), 7000);
  }
  if (phase.value === "sitting" && elapsed >= SETTLE + MINUTE) {
    phase.value = "done";
    nextTick(() => dialogRef.value?.querySelector(".sit-again")?.focus());
    return;
  }
  raf = requestAnimationFrame(tick);
}

// The visitor says they caught a thought.
function caught() {
  if (phase.value !== "sitting") return;
  const now = performance.now();
  if (now - lastMark < 500) return; // a double tap is one thought
  lastMark = now;
  const through = ((now - startedAt) / 1000 - SETTLE) / MINUTE;
  marks.value = [...marks.value, Math.max(0, Math.min(1, through))];
  nudged.value = true;
  clearTimeout(nudgeTimer);
  nudgeTimer = setTimeout(() => (nudged.value = false), 2600);
}

function onPress(e) {
  if (e.target.closest("button")) return; // End, Sit again, Back to the page
  caught();
}

function onKey(e) {
  if (e.key === "Escape") {
    close();
    return;
  }
  if ((e.key === " " || e.key === "Enter") && !e.target.closest?.("button")) {
    e.preventDefault();
    caught();
  }
}

function begin() {
  phase.value = "settle";
  marks.value = [];
  nudged.value = false;
  hintGone.value = false;
  lastMark = -Infinity;
  clearTimeout(hintTimer);
  startedAt = performance.now();
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(tick);
  nextTick(() => dialogRef.value?.focus());
}

function start() {
  open.value = true;
  document.body.style.overflow = "hidden";
  // keep keyboard and screen-reader focus inside the sit
  document.querySelectorAll("body > #app > *").forEach((el) => {
    if (!el.inert) {
      el.inert = true;
      inerted.push(el);
    }
  });
  window.addEventListener("keydown", onKey);
  begin();
}

function close() {
  if (!open.value) return;
  open.value = false;
  cancelAnimationFrame(raf);
  clearTimeout(nudgeTimer);
  clearTimeout(hintTimer);
  document.body.style.overflow = "";
  inerted.splice(0).forEach((el) => (el.inert = false));
  window.removeEventListener("keydown", onKey);
  nextTick(() => triggerRef.value?.focus());
}

onBeforeUnmount(close);
</script>

<template>
  <button ref="triggerRef" class="sit-trigger" type="button" @click="start">
    Sit for a minute
  </button>

  <Teleport to="body">
    <Transition name="sit">
      <div
        v-if="open"
        ref="dialogRef"
        class="sit"
        role="dialog"
        aria-modal="true"
        aria-label="Sit for a minute"
        tabindex="-1"
        @pointerdown="onPress"
      >
        <button class="sit-end" type="button" @click="close">End</button>

        <div class="sit-stage">
          <svg class="sit-figure" viewBox="0 0 120 80" fill="none" aria-hidden="true">
            <path class="inward" :class="{ faint: nudged }" :d="inward" />
            <path class="ink" :d="sitter.d" :transform="sitter.transform" />
            <circle class="head" :cx="sitter.head.cx" :cy="sitter.head.cy" :r="sitter.head.r" />
          </svg>

          <!-- The minute, shown only once it is over: nothing to watch meanwhile. -->
          <svg
            class="sit-line"
            :class="{ shown: phase === 'done' }"
            :viewBox="`-6 0 ${TRACK + 12} 24`"
            fill="none"
            aria-hidden="true"
          >
            <path class="drawn" :d="`M0,12 H${TRACK}`" />
            <path v-for="(m, i) in marks" :key="i" class="mark" :d="`M${m * TRACK},5 v14`" />
          </svg>

          <p class="sit-words" aria-live="polite">
            <template v-if="phase === 'done'">
              <span class="sit-summary">{{ summary }}</span>
              <span class="sit-quote">
                Being completely with the breath for one whole minute is difficult. Thoughts flood
                the mind.
              </span>
            </template>
            <span v-else-if="nudged">Back to the breath.</span>
            <span v-else class="sit-how" :class="{ gone: hintGone }">
              <span>Stay with your breath for one minute.</span>
              <span>
                Each time you catch a thought pulling you away,
                <span class="if-hover">click</span><span class="if-touch">tap</span>
                anywhere and come back.
              </span>
            </span>
          </p>

          <div v-if="phase === 'done'" class="sit-actions">
            <button class="sit-again" type="button" @click="begin">Sit again</button>
            <button type="button" @click="close">Back to the page</button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.sit-trigger {
  display: inline-block;
  margin-top: 18px;
  padding: 0 0 3px;
  border: 0;
  border-bottom: 1px solid var(--green);
  background: none;
  color: var(--ink);
  font-family: var(--mono);
  font-size: 12px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  cursor: pointer;
}
.sit-trigger:hover {
  color: var(--green);
}
.sit-trigger:focus-visible,
.sit button:focus-visible {
  outline: 2px solid var(--green);
  outline-offset: 4px;
}

.sit {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: grid;
  place-items: center;
  padding: 24px;
  background: #f2f1e9;
  outline: none;
}

.sit-stage {
  display: grid;
  justify-items: center;
  width: min(560px, 100%);
}

.sit-figure {
  width: min(250px, 62vw);
  height: auto;
  overflow: visible;
  mix-blend-mode: multiply;
}
.ink,
.head {
  stroke: #182724;
  stroke-width: 2.2;
  stroke-linecap: round;
  stroke-linejoin: round;
  vector-effect: non-scaling-stroke;
}
.head {
  fill: #fff;
}
.inward {
  stroke: var(--green);
  stroke-width: 1.3;
  stroke-linecap: round;
  stroke-dasharray: 2.5 4.5;
  vector-effect: non-scaling-stroke;
  opacity: 0.6;
  transition: opacity 0.9s ease;
}
.inward.faint {
  opacity: 0.14;
}

.sit-line {
  width: 100%;
  height: auto;
  margin-top: 34px;
  overflow: visible;
  opacity: 0;
  transition: opacity 1.4s ease;
}
.sit-line.shown {
  opacity: 1;
}
.drawn {
  stroke: var(--green);
  stroke-width: 1.4;
  stroke-linecap: round;
  stroke-dasharray: 2.5 4.5;
  vector-effect: non-scaling-stroke;
  opacity: 0.8;
}
.mark {
  stroke: var(--coral);
  stroke-width: 1.5;
  stroke-linecap: round;
  vector-effect: non-scaling-stroke;
  opacity: 0.8;
}

.sit-words {
  display: grid;
  gap: 10px;
  min-height: 6.4em;
  align-content: start;
  margin: 26px 0 0;
  color: var(--muted);
  font-size: 15px;
  line-height: 1.5;
  text-align: center;
}
.sit-how {
  display: grid;
  gap: 4px;
  max-width: 40ch;
  margin: 0 auto;
  transition: opacity 1.6s ease;
}
.sit-how.gone {
  opacity: 0;
}
.sit-quote {
  max-width: 44ch;
  margin: 0 auto;
}
.if-touch {
  display: none;
}
@media (hover: none) {
  .if-hover {
    display: none;
  }
  .if-touch {
    display: inline;
  }
}
.sit-summary {
  color: var(--ink);
  font-family: var(--serif);
  font-size: 22px;
  line-height: 1.25;
}

.sit-actions {
  display: flex;
  gap: 26px;
  margin-top: 22px;
}
.sit-actions button,
.sit-end {
  padding: 6px 0 3px;
  border: 0;
  border-bottom: 1px solid currentColor;
  background: none;
  color: var(--ink);
  font-family: var(--mono);
  font-size: 12px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  cursor: pointer;
}
.sit-end {
  position: absolute;
  top: 22px;
  right: 24px;
  color: var(--muted);
}

.sit-enter-active,
.sit-leave-active {
  transition: opacity 0.7s ease;
}
.sit-enter-from,
.sit-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .sit-enter-active,
  .sit-leave-active,
  .inward,
  .sit-line,
  .sit-how {
    transition: none;
  }
}
</style>
