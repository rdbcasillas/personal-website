<script setup>
// A section's header strip: its small label at the left and a small ink
// drawing at the right, both standing on the section's dividing rule, in the same pen
// as the circle in PracticeSection. Each one is a few seconds of animation
// that plays when it scrolls into view and rests on its last frame. It plays
// again when pointed at or tapped, or when it is scrolled back to after
// having left the window. Decorative only. It is drawn inside a
// zero-height wrapper and lifted above the rule, so it takes no room in the
// layout; place it as the first child of a section.
import { ref, computed, onMounted, onBeforeUnmount } from "vue";
import { figure } from "../sketch/figures.js";
import { rig, at, mix, bezier } from "../sketch/rig.js";

const props = defineProps({
  // which drawing; leave out for a section that only needs its label up here
  scene: { type: String, default: "" },
  // the section's small label, set on the rule at the left
  label: { type: String, default: "" },
});

const GREEN = "#0f7b66";
const BLUE = "#2c6f93";
const CORAL = "#d75f49";
const OCHRE = "#c49628";

// Every scene is drawn in a 180 x 72 box whose bottom edge is the floor
// (the section rule). A figure's hips go 7 above the floor: y = 65.
const HIP = 65;
// Points relative to where a figure sits: rel(84)(x, y) -> [84 + x, 65 + y].
const rel = (ox) => (x, y) => [ox + x, HIP + y];
const clamp01 = (n) => Math.max(0, Math.min(1, n));

// What a frame is made of, drawn in order:
//   { ink: d }                       an ink line
//   { ink: d, solid: true }          an ink outline filled with paper
//   { band: d, color, width, round } a coloured stroke
//   { thread: d, color, reveal }     a dashed coloured line, drawn up to `reveal`
//   { dot: [x, y], color, r }        a coloured dot
//   { person: joints }  /  { still: figure(...) }   a stick figure
// Any of them can carry `transform` and `opacity`.

const scenes = {
  // Drawing the spiral that the chart below is: one strand, coloured by lane.
  timeline: {
    length: 4.1,
    frame(t) {
      const P = rel(82);
      const centre = P(25, -34);
      const TURNS = 2.25;
      const lanes = [BLUE, GREEN, CORAL, OCHRE];
      // a point on the spiral, u from 0 (the middle) to 1 (the outer end)
      const spiral = (u) => {
        const a = Math.PI * 0.5 + u * TURNS * Math.PI * 2;
        const r = 1.5 + 12 * u;
        return [centre[0] + Math.cos(a) * r, centre[1] + Math.sin(a) * r];
      };
      const drawn = at(t, [[0.8, 0], [3.3, 1]]);
      const strand = lanes.map((color, i) => {
        const from = i / lanes.length;
        const to = Math.min(drawn, (i + 1) / lanes.length);
        if (to <= from) return null;
        const pts = [];
        for (let u = from; u < to; u += 0.01) pts.push(spiral(u));
        pts.push(spiral(to));
        return { band: `M${pts.map((p) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`).join(" L")}`, color, width: 1.7, round: true };
      });
      // the pencil: at rest by the side, then following the end of the strand
      const lean = at(t, [[0.3, 0], [0.8, 1], [3.3, 1], [3.8, 0]]);
      const shoulder = P(2.5 * lean, -41);
      const tipDrawing = spiral(drawn);
      const reach = Math.hypot(tipDrawing[0] - shoulder[0], tipDrawing[1] - shoulder[1]) || 1;
      const handDrawing = [
        tipDrawing[0] - ((tipDrawing[0] - shoulder[0]) / reach) * 10,
        tipDrawing[1] - ((tipDrawing[1] - shoulder[1]) / reach) * 10,
      ];
      const handRest = P(7.5, -22);
      const tipRest = P(9.8, -12.3);
      const hand = mix(handRest, handDrawing, lean);
      const tip = mix(tipRest, tipDrawing, lean);
      return [
        ...strand.filter(Boolean),
        {
          person: {
            hip: P(0, -22),
            neck: P(3 * lean, -44),
            head: P(4.5 * lean, -52),
            handL: P(-7.5, -22),
            handR: hand,
            kneeL: P(-2.2, -7.5),
            footL: P(-4.5, 7),
            kneeR: P(2.2, -7.5),
            footR: P(4.5, 7),
          },
        },
        { ink: `M${hand[0]},${hand[1]} L${tip[0]},${tip[1]}`, fine: true },
        { dot: tip, color: lanes[Math.min(3, Math.floor(drawn * 4))], r: 1.3, opacity: 0.9 },
      ];
    },
  },

  // At the bench: three blows of the hammer to join two boards.
  work: {
    length: 3.7,
    frame(t) {
      const P = rel(90);
      const NAIL_X = 117;
      const BOARD_TOP = 37.5;
      const strikes = [0.95, 1.75, 2.55];
      // the hammer hand, and which way the handle points (degrees, 0 = to the right)
      const rest = { hand: P(7.5, -22), angle: 82 };
      const up = { hand: P(10, -48), angle: -102 };
      const down = { hand: [NAIL_X - 10.6, BOARD_TOP - 5.4], angle: 14 };
      const swing = [[0.3, rest]];
      strikes.forEach((when) => swing.push([when - 0.2, up], [when, down], [when + 0.14, down]));
      swing.push([3.3, rest]);
      const hammer = at(t, swing);
      const steady = at(t, [
        [0.3, P(-7.5, -22)],
        [0.7, [109.5, BOARD_TOP - 0.5]],
        [2.8, [109.5, BOARD_TOP - 0.5]],
        [3.3, P(-7.5, -22)],
      ]);
      const landed = strikes.filter((when) => t >= when).length;
      const nail = [5.2, 3.5, 1.8, 0.4][landed];
      const sinceBlow = landed ? t - strikes[landed - 1] : 9;
      const spark = Math.max(0, 1 - sinceBlow / 0.22);
      const lean = at(t, [[0.3, 0], [0.7, 1], [2.9, 1], [3.3, 0]]);
      return [
        // the bench
        { ink: "M108,44 L105,72 M146,44 L149,72 M106.5,58 H147.5" },
        { ink: "M103,40.5 h48 v3.5 h-48 z", solid: true },
        // the work: a board, and an upright being fixed to it
        { ink: "M107,37.5 h34 v3 h-34 z", solid: true },
        { band: "M107,39 h34", color: OCHRE, width: 1.2 },
        { ink: "M137,21 h3.5 v16.5 h-3.5 z", solid: true },
        { band: "M138.75,21 v16.5", color: OCHRE, width: 1.2 },
        { ink: `M${NAIL_X},${BOARD_TOP} v${-nail}`, fine: true },
        {
          band: "M-4.5,-2.5 l-3,-2.5 M0,-4.5 v-4 M4.5,-2.5 l3,-2.5",
          color: CORAL,
          width: 1.2,
          round: true,
          transform: `translate(${NAIL_X} ${BOARD_TOP - nail})`,
          opacity: spark,
        },
        {
          person: {
            hip: P(0, -22),
            neck: P(2.5 * lean, -44),
            head: P(3.5 * lean, -52),
            handL: steady,
            handR: hammer.hand,
            kneeL: P(-2.2, -7.5),
            footL: P(-4.5, 7),
            kneeR: P(2.2, -7.5),
            footR: P(4.5, 7),
          },
        },
        // the hammer: handle, then its head across the end
        {
          ink: "M0,0 H11",
          transform: `translate(${hammer.hand[0]} ${hammer.hand[1]}) rotate(${hammer.angle})`,
        },
        {
          ink: "M9,-3.6 h4.2 v7.2 h-4.2 z",
          solid: true,
          transform: `translate(${hammer.hand[0]} ${hammer.hand[1]}) rotate(${hammer.angle})`,
        },
      ];
    },
  },

  // Taking the top book off the pile, opening it, turning a page.
  reading: {
    length: 4.1,
    frame(t) {
      const P = rel(92);
      const H = 8.5; // half the height of the book once it faces us
      // the book: its centre and half-size while it is closed
      const book = at(t, [
        [1.0, { c: [126, 51], w: 12, h: 3 }], // lying on top of the pile
        [1.45, { c: [111, 38], w: 10, h: 5.5 }], // lifted across
        [1.9, { c: P(0, -10.5), w: 7, h: H }], // held up, cover toward us
      ]);
      const open = at(t, [[2.0, 0], [2.7, 1]]);
      const [cx, cy] = book.c;
      const W = book.w + 6.5 * open; // width of one page once open
      const rect = (x0, y0, w, h) => `M${x0},${y0} h${w} v${h} h${-w} z`;
      const page = (side) =>
        `M${cx},${cy - H} Q${cx + side * W * 0.5},${cy - H - 2.2 * open} ${cx + side * W},${cy - H} ` +
        `V${cy + H} Q${cx + side * W * 0.5},${cy + H - 2.2 * open} ${cx},${cy + H} Z`;
      const lines = (side) => {
        const x0 = side < 0 ? cx - W + 2.5 : cx + 2.5;
        return [-4, -1, 2].map((dy, i) => `M${x0},${cy + dy} h${(W - 5) * (i === 2 ? 0.6 : 1)}`).join(" ");
      };
      // a page going over, right to left
      const turn = at(t, [[3.1, 0], [3.8, Math.PI]]);
      const turning = t > 3.1 && t < 3.8;
      const tx = cx + W * Math.cos(turn);
      const lift = 2.8 * Math.sin(turn);
      // hands: the right one fetches the book, then both hold its lower corners
      const sideR = at(t, [[1.0, -1], [1.9, 1]]);
      const grip = at(t, [[1.0, 0], [1.9, 4]]);
      const handR =
        t < 1.0
          ? at(t, [[0.3, P(12, 1)], [1.0, [114.5, 51]]])
          : [cx + sideR * W, cy + grip];
      const handL = at(t, [[1.3, P(-12, 1)], [1.9, [cx - W, cy + 4]]]);
      const pile = [
        [rect(114, 66, 24, 6), "M119,66 v6", BLUE],
        [rect(116, 60, 21, 6), "M132,60 v6", OCHRE],
        [rect(113, 54, 25, 6), "M118,54 v6", GREEN],
        [rect(46, 66, 25, 6), "M65,66 v6", GREEN],
        [rect(49, 60, 20, 6), "M54,60 v6", BLUE],
      ];
      const items = [
        ...pile.flatMap(([d, band, color]) => [{ ink: d, solid: true }, { band, color }]),
        {
          person: {
            hip: P(0, 0),
            neck: P(0, -22),
            head: P(at(t, [[0.3, 0], [0.9, 1.2], [1.9, 0]]), -30 + at(t, [[2.0, 0], [2.7, 0.8]])),
            handL: t < 1.9 ? handL : [cx - W, cy + 4],
            handR,
            kneeL: P(-15, 4),
            footL: P(5, 7),
            kneeR: P(15, 4),
            footR: P(-5, 7),
          },
        },
      ];
      if (open <= 0) {
        // closed: one cover, with its coloured band near the spine
        items.push({ ink: rect(cx - book.w, cy - book.h, book.w * 2, book.h * 2), solid: true });
        items.push({ band: `M${cx - book.w + 4},${cy - book.h} v${book.h * 2}`, color: CORAL });
      } else {
        // open: the cover showing as an edge beneath two pages
        items.push({ band: `M${cx - W},${cy + H + 1.3} H${cx + W}`, color: CORAL, width: 2, opacity: 0.8 });
        items.push({ ink: page(-1), solid: true }, { ink: page(1), solid: true });
        items.push({ ink: `${lines(-1)} ${lines(1)}`, fine: true, opacity: open * open * 0.5 });
        if (turning) {
          items.push({
            ink: `M${cx},${cy - H} L${tx},${cy - H - lift} V${cy + H - lift} L${cx},${cy + H} Z`,
            solid: true,
            opacity: 0.9,
          });
        }
      }
      return items;
    },
  },

  // Opening the box and taking out an old card to look at.
  archive: {
    length: 3.9,
    frame(t) {
      const P = rel(70);
      const hinge = [124, 52];
      const lid = at(t, [[1.0, 0], [1.7, 32], [2.2, 110], [2.45, 104]]); // degrees open
      const lidCorner = (deg) => {
        const r = (deg * Math.PI) / 180;
        return [hinge[0] - 40 * Math.cos(r), hinge[1] - 40 * Math.sin(r)];
      };
      // the card that gets taken out (its top-left corner)
      const card = at(t, [
        [2.5, [98, 45]],
        [2.95, [98, 29]],
        [3.4, [84, 24]],
      ]);
      const grip = at(t, [[2.95, [1, 2]], [3.4, [2, 14]]]);
      let hand;
      if (t < 1.0) hand = at(t, [[0.3, P(8, 1)], [1.0, lidCorner(0)]]);
      else if (t < 1.7) hand = lidCorner(lid);
      else if (t < 2.5) hand = at(t, [[1.7, lidCorner(32)], [2.15, P(22, -15)], [2.5, [99, 47]]]);
      else hand = [card[0] + grip[0], card[1] + grip[1]];
      const sheet = (x, y) => `M${x},${y} h13 v16 h-13 z`;
      return [
        { ink: sheet(88, 47), solid: true },
        { band: "M90,49.8 h6", color: BLUE },
        { ink: sheet(108, 48), solid: true },
        { band: "M110,50.8 h6", color: GREEN },
        { ink: sheet(card[0], card[1]), solid: true },
        { band: `M${card[0] + 2},${card[1] + 2.8} h6`, color: CORAL },
        { ink: "M84,52 h40 v20 h-40 z", solid: true },
        { ink: "M84,45 h40 v7 h-40 z", solid: true, transform: `rotate(${lid} ${hinge[0]} ${hinge[1]})` },
        {
          person: {
            hip: P(0, -1),
            neck: P(0, -23),
            head: P(at(t, [[2.95, 0], [3.4, 1]]), -30),
            handL: P(8, 1),
            handR: hand,
            bendL: 1,
            bendR: 1,
            kneeL: P(13, 4),
            footL: P(-5, 6.5),
            kneeR: P(13, 4),
            footR: P(-5, 6.5),
          },
        },
      ];
    },
  },

  // Taking in what three people have to teach, and growing with each one.
  formative: {
    length: 3.8,
    frame(t) {
      const elders = [
        figure("stand", { x: 30, y: HIP, scale: 0.93 }),
        figure("stand", { x: 56, y: HIP, scale: 0.82 }),
        figure("stand", { x: 82, y: HIP, scale: 1 }),
      ];
      const colors = [BLUE, CORAL, OCHRE];
      const arrives = [1.1, 2.0, 2.9]; // when each teaching reaches him
      const sizes = [0.58, 0.72, 0.86, 1];
      // he starts small and grows a step each time one lands, with a little spring
      const growth = [[0, sizes[0]]];
      arrives.forEach((when, i) =>
        growth.push([when, sizes[i]], [when + 0.3, sizes[i + 1] + 0.035], [when + 0.5, sizes[i + 1]])
      );
      const size = at(t, growth);
      const me = figure("crossed", { x: 148, y: 72 - 7 * size, scale: size });
      const items = [];
      elders.forEach((e, i) => {
        const from = [e.head.cx + e.head.r + 3, e.head.cy + 1];
        const to = [me.head.cx - me.head.r - 3.5, me.head.cy + (i - 1) * 2.5 * size];
        const ctrl = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + 7];
        const reveal = at(t, [[arrives[i] - 0.85, 0], [arrives[i], 1]]);
        items.push({
          thread: `M${from} Q${ctrl} ${to}`,
          color: colors[i],
          reveal,
          opacity: at(t, [[arrives[i], 0.7], [arrives[i] + 0.6, 0.45]]),
        });
        // what is being passed along: a dot riding the line, then taken in
        if (reveal > 0) {
          const v = 1 - reveal;
          const riding = [
            v * v * from[0] + 2 * v * reveal * ctrl[0] + reveal * reveal * to[0],
            v * v * from[1] + 2 * v * reveal * ctrl[1] + reveal * reveal * to[1],
          ];
          const taken = at(t, [[arrives[i], 0], [arrives[i] + 0.3, 1]]);
          items.push({
            dot: mix(riding, [me.head.cx, me.head.cy + 14 * size], taken),
            color: colors[i],
            r: 2.1,
            opacity: 0.9 * (1 - taken),
          });
        }
      });
      return [...items, ...elders.map((e) => ({ still: e })), { still: me }];
    },
  },

  // At a table with a diary: open it, lean in, and write a few lines.
  writing: {
    length: 4.4,
    frame(t) {
      const TABLE = 48; // the table top
      // The diary lies flat, drawn a little from above so its pages show:
      // the spine runs from the near edge of the table back and to the right.
      const S0 = [116, TABLE];
      const S1 = [119.5, 40];
      const PAGE = 11;
      const quad = (a, b, v) =>
        `M${a[0]},${a[1]} L${a[0] + v[0]},${a[1] + v[1]} L${b[0] + v[0]},${b[1] + v[1]} L${b[0]},${b[1]} Z`;
      // the cover going over, from lying on the right-hand page to lying open on the left
      const turn = (at(t, [[0.8, 0], [1.4, 180]]) * Math.PI) / 180;
      const flap = [PAGE * Math.cos(turn), -10 * Math.sin(turn)];
      const spineMid = mix(S0, S1, 0.5);
      // a point on the right-hand page: u across it, k from its far edge toward us
      const onPage = (u, k) => {
        const row = mix(S1, S0, k);
        return [row[0] + PAGE * u, row[1]];
      };
      const rows = [
        { k: 0.24, from: 1.85, to: 2.5, end: 0.86 },
        { k: 0.5, from: 2.7, to: 3.35, end: 0.86 },
        { k: 0.76, from: 3.55, to: 4.05, end: 0.56 }, // still mid-sentence
      ];
      const wave = (u, i) => 0.6 * Math.sin(u * 21 + i * 2);
      const scrawl = (row, i, upTo) => {
        const pts = [];
        for (let u = 0.14; u < upTo; u += 0.03) pts.push([onPage(u, row.k), wave(u, i)]);
        pts.push([onPage(upTo, row.k), wave(upTo, i)]);
        return `M${pts.map(([p, dy]) => `${p[0].toFixed(2)},${(p[1] + dy).toFixed(2)}`).join(" L")}`;
      };
      // where the pen's tip is: resting on the table, then along each line
      const tipKeys = [[1.4, [104.5, TABLE - 0.5]]];
      rows.forEach((row) => tipKeys.push([row.from, onPage(0.14, row.k)], [row.to, onPage(row.end, row.k)]));
      const tip = at(t, tipKeys);
      const penHand = [tip[0] + 1.1, tip[1] - 3];
      // the other hand opens the cover, then goes back to the lap
      const lap = [106.5, 53.5];
      const onCover = [spineMid[0] + flap[0] * 0.85, spineMid[1] + flap[1] * 0.85];
      const otherHand =
        t < 0.8
          ? at(t, [[0.3, lap], [0.8, onCover]])
          : t < 1.4
            ? onCover
            : at(t, [[1.4, onCover], [1.8, lap]]);
      const lean = at(t, [[0.2, 0], [0.75, 1]]);
      const items = [
        // the chair
        { ink: "M86,59 H102 M87.5,59 L86.5,72 M100.5,59 L101.5,72 M87.5,59 L85.5,34" },
        // the table, and a mug on it
        { ink: "M117.5,51 L116.5,72 M154.5,51 L155.5,72 M117,62 H155" },
        { ink: "M101,48 h59 v3 h-59 z", solid: true },
        { ink: "M152,43 q3.4,1.6 0,3.4", fine: true },
        { ink: "M146.5,41 h5.5 v7 h-5.5 z", solid: true },
        { band: "M146.5,44 h5.5", color: OCHRE, width: 1.4 },
        // the diary: the right-hand page, then the cover over it or open beside it
        { ink: quad(S0, S1, [PAGE, 0]), solid: true },
      ];
      rows.forEach((row, i) => {
        const done = at(t, [[row.from, 0], [row.to, 1]]);
        if (done > 0) {
          items.push({
            band: scrawl(row, i, 0.14 + (row.end - 0.14) * done),
            color: BLUE,
            width: 1.05,
            round: true,
            opacity: 1,
          });
        }
      });
      items.push({ ink: quad(S0, S1, flap), solid: true });
      if (turn < Math.PI / 2) {
        // the cover's band, seen only while its outside faces up
        const a = [S0[0] + flap[0] * 0.55, S0[1] + flap[1] * 0.55];
        const b = [S1[0] + flap[0] * 0.55, S1[1] + flap[1] * 0.55];
        items.push({ band: `M${a[0]},${a[1]} L${b[0]},${b[1]}`, color: CORAL, width: 2.2, opacity: 0.85 });
      }
      items.push(
        {
          person: {
            hip: [95, 55.5],
            neck: mix([98, 33.7], [103, 34.6], lean),
            head: mix([99, 25.7], [106.6, 27.3], lean),
            handL: otherHand,
            handR: penHand,
            bendR: 1,
            kneeL: [109.5, 56.6],
            footL: [108, 72],
            kneeR: [110.5, 56],
            footR: [112.5, 72],
          },
        },
        { ink: `M${tip[0]},${tip[1]} L${tip[0] + 3.2},${tip[1] - 8.5}`, fine: true }
      );
      return items;
    },
  },

  // A paper plane arrives; it gets caught, unfolded and read.
  connect: {
    length: 3.6,
    frame(t) {
      const P = rel(72);
      const flight = [[184, 12], [150, -8], [124, 46], [90, 38]];
      const u = at(t, [[0.3, 0], [1.8, 1]]);
      const plane = bezier(...flight, u);
      const handR = at(t, [
        [1.1, P(12, 1)],
        [1.8, [90, 38]],
        [2.6, P(9.5, -7)],
      ]);
      const handL = at(t, [[1.9, P(-12, 1)], [2.6, P(-9.5, -7)]]);
      const planeAt = t < 1.8 ? [plane.x, plane.y] : handR;
      const planeOpacity = t < 1 ? at(t, [[0.25, 0], [0.45, 1]]) : at(t, [[1.85, 1], [2.2, 0]]);
      const sheet = at(t, [
        [1.9, { c: [90, 38], s: 0.45, r: -24, o: 0 }],
        [2.3, { c: [84, 44], s: 0.8, r: -10, o: 1 }],
        [2.6, { c: P(0, -10.5), s: 1, r: 0, o: 1 }],
      ]);
      const words = at(t, [[2.6, 0], [3.0, 1]]);
      const place = `translate(${sheet.c[0]} ${sheet.c[1]}) rotate(${sheet.r}) scale(${sheet.s})`;
      return [
        {
          thread: `M${flight[0]} C${flight[1]} ${flight[2]} ${flight[3]}`,
          color: GREEN,
          reveal: u,
          opacity: at(t, [[1.8, 0.6], [3.0, 0.32]]),
        },
        {
          person: {
            hip: P(0, 0),
            neck: P(0, -22),
            head: P(0, -30 + at(t, [[2.3, 0], [2.8, 0.8]])),
            handL,
            handR,
            kneeL: P(-15, 4),
            footL: P(5, 7),
            kneeR: P(15, 4),
            footR: P(-5, 7),
          },
        },
        {
          ink: "M7,0 L-7,-4.5 L-4,0 L-7,3.5 Z M7,0 L-4,0",
          solid: true,
          transform: `translate(${planeAt[0]} ${planeAt[1]}) rotate(${t < 1.8 ? plane.angle : 200})`,
          opacity: planeOpacity,
        },
        { ink: "M-8,-8.5 h16 v17 h-16 z", solid: true, transform: place, opacity: sheet.o },
        {
          ink: "M-5,-4.5 h10 M-5,-1 h10 M-5,2.5 h6",
          transform: place,
          opacity: words * 0.55,
          fine: true,
        },
      ];
    },
  },
};

const reduced =
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const scene = scenes[props.scene] ?? { length: 0, frame: () => [] };
const svgRef = ref(null);
// Before it has been seen: the first frame. Without motion: the last one.
const time = ref(reduced ? scene.length : 0);
const uid = `sk-${props.scene}`;

const items = computed(() =>
  scene.frame(time.value).map((item, i) => {
    if (item.person) return { ...item, ...rig(item.person), kind: "figure" };
    if (item.still) {
      return { kind: "figure", d: item.still.d, head: item.still.head, transform: item.still.transform };
    }
    if (item.thread) return { ...item, kind: "thread", mask: `${uid}-${i}` };
    if (item.dot) return { ...item, kind: "dot" };
    if (item.band) return { ...item, kind: "band" };
    return { ...item, kind: "ink" };
  })
);

let raf = 0;
let startedAt = 0;

function tick(now) {
  time.value = Math.min(scene.length, (now - startedAt) / 1000);
  raf = time.value < scene.length ? requestAnimationFrame(tick) : 0;
}

function play() {
  if (reduced || raf) return;
  startedAt = performance.now();
  raf = requestAnimationFrame(tick);
}

// It plays each time it comes into view, not on a loop: once it has left the
// window altogether it is wound back to its first frame and armed again, so
// someone who scrolled past too fast sees it when they come back.
let enterObserver = null;
let leaveObserver = null;
let armed = true;

onMounted(() => {
  if (!svgRef.value) return;
  if (reduced || typeof IntersectionObserver === "undefined") {
    time.value = scene.length;
    return;
  }
  enterObserver = new IntersectionObserver(
    (entries) => {
      if (!entries[0].isIntersecting || !armed) return;
      armed = false;
      play();
    },
    // wait until it is well inside the window, not just peeking in
    { threshold: 1, rootMargin: "0px 0px -18% 0px" }
  );
  leaveObserver = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting) return;
    cancelAnimationFrame(raf);
    raf = 0;
    time.value = 0;
    armed = true;
  });
  enterObserver.observe(svgRef.value);
  leaveObserver.observe(svgRef.value);
});

onBeforeUnmount(() => {
  enterObserver?.disconnect();
  leaveObserver?.disconnect();
  cancelAnimationFrame(raf);
});
</script>

<template>
  <div class="perch">
    <p v-if="label" class="perch-label">{{ label }}</p>
    <svg
      v-if="props.scene"
      ref="svgRef"
      class="ink-sketch"
      aria-hidden="true"
      viewBox="0 0 180 72"
      fill="none"
      @pointerenter="play"
      @pointerdown="play"
    >
      <defs>
        <template v-for="(item, i) in items" :key="`m${i}`">
          <mask
            v-if="item.kind === 'thread'"
            :id="item.mask"
            maskUnits="userSpaceOnUse"
            x="-20"
            y="-20"
            width="220"
            height="112"
          >
            <path
              :d="item.thread"
              stroke="#fff"
              stroke-width="6"
              pathLength="1"
              stroke-dasharray="1 1"
              :stroke-dashoffset="1 - (item.reveal ?? 1)"
            />
          </mask>
        </template>
      </defs>

      <template v-for="(item, i) in items" :key="i">
        <g v-if="item.kind === 'figure'">
          <path class="ink" :d="item.d" :transform="item.transform" />
          <circle class="head" :cx="item.head.cx" :cy="item.head.cy" :r="item.head.r" />
        </g>
        <path
          v-else-if="item.kind === 'thread'"
          class="thread"
          :d="item.thread"
          :stroke="item.color"
          :mask="`url(#${item.mask})`"
          :opacity="item.opacity ?? 0.6"
        />
        <circle
          v-else-if="item.kind === 'dot'"
          :cx="item.dot[0]"
          :cy="item.dot[1]"
          :r="item.r || 1.7"
          :fill="item.color"
          :opacity="item.opacity ?? 0.7"
        />
        <path
          v-else-if="item.kind === 'band'"
          class="band"
          :class="{ round: item.round }"
          :d="item.band"
          :stroke="item.color"
          :stroke-width="item.width || 2.4"
          :transform="item.transform"
          :opacity="item.opacity ?? 0.75"
        />
        <path
          v-else
          class="ink"
          :class="{ solid: item.solid, fine: item.fine }"
          :d="item.ink"
          :transform="item.transform"
          :opacity="item.opacity ?? 1"
        />
      </template>
    </svg>
  </div>
</template>

<style scoped>
/* No height of its own: the drawing is lifted out above the section's rule. */
.perch {
  position: relative;
  height: 0;
  pointer-events: none;
}

/* The section's label, standing on the rule at the left: with the drawing at
   the right it marks the rule as the start of this section, not the tail of
   the one before. */
.perch-label {
  position: absolute;
  left: 0;
  bottom: calc(var(--perch-lift, 17px) + 9px);
  margin: 0;
  color: var(--green);
  font-family: var(--mono);
  font-size: 12px;
  line-height: 1;
  text-transform: uppercase;
}

.ink-sketch {
  position: absolute;
  right: 10px;
  /* up past the section's top padding and its 1px rule */
  bottom: var(--perch-lift, 17px);
  display: block;
  width: 185px;
  height: auto;
  overflow: visible;
  pointer-events: auto;
  touch-action: manipulation;
  /* white heads and props show the page through, and hide lines behind them */
  mix-blend-mode: multiply;
}

.ink {
  stroke: #182724;
  stroke-width: 1.9;
  stroke-linecap: round;
  stroke-linejoin: round;
  vector-effect: non-scaling-stroke;
}

.ink.solid {
  fill: #fff;
  stroke-width: 1.5;
}

.ink.fine {
  stroke-width: 1;
}

.head {
  fill: #fff;
  stroke: #182724;
  stroke-width: 1.9;
  vector-effect: non-scaling-stroke;
}

.band {
  stroke-linecap: butt;
}
.band.round {
  stroke-linecap: round;
  stroke-linejoin: round;
}

.thread {
  stroke-width: 1.15;
  stroke-linecap: round;
  stroke-dasharray: 2.5 4.5;
}

@media (max-width: 680px) {
  .ink-sketch {
    right: 4px;
    width: 150px;
  }
}
</style>
