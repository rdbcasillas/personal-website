// A small jointed stick figure, for the drawings that move. Where figures.js
// stores whole poses as fixed path data, this builds the path from joints so a
// pose can be blended into another: give it a hip, a neck, a head, two hands
// and two legs, and it bends the elbows itself.
//
// All points are [x, y] in the drawing's own units, y growing downward.

export const HEAD_R = 7;
const ARM = 26; // shoulder to hand when the arm is straight

const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const lerp = (a, b, u) => a + (b - a) * u;
const f = (n) => Math.round(n * 100) / 100;
const pt = (p) => `${f(p[0])},${f(p[1])}`;

// One arm as a curve from the shoulder to the hand. The elbow is not a joint
// you set: the shorter the reach, the more the arm bows, toward `side`.
function arm(shoulder, hand, side) {
  const dx = hand[0] - shoulder[0];
  const dy = hand[1] - shoulder[1];
  const d = Math.hypot(dx, dy) || 1;
  const bow = Math.sqrt(Math.max(0, (ARM / 2) ** 2 - (d / 2) ** 2)) * 0.6 * side;
  const m = mid(shoulder, hand);
  const c = [m[0] + (-dy / d) * bow, m[1] + (dx / d) * bow];
  return `M${pt(shoulder)} Q${pt(c)} ${pt(hand)}`;
}

// joints: { hip, neck, head, handL, handR, kneeL, footL, kneeR, footR,
//           toeL?, toeR?, curvedLegs?, bendL?, bendR? }
// bendL / bendR pick which way each elbow points (1 or -1).
export function rig(j) {
  const shoulder = [lerp(j.neck[0], j.hip[0], 0.14), lerp(j.neck[1], j.hip[1], 0.14)];
  const spineMid = mid(j.hip, j.neck);
  const parts = [
    `M${pt(j.hip)} Q${f(spineMid[0] + 0.5)},${f(spineMid[1])} ${pt(j.neck)}`,
    arm(shoulder, j.handL, j.bendL ?? 1),
    arm(shoulder, j.handR, j.bendR ?? -1),
  ];
  for (const s of ["L", "R"]) {
    const knee = j[`knee${s}`];
    const foot = j[`foot${s}`];
    const toe = j[`toe${s}`];
    parts.push(
      (j.curvedLegs ? `M${pt(j.hip)} Q${pt(knee)} ${pt(foot)}` : `M${pt(j.hip)} L${pt(knee)} L${pt(foot)}`) +
        (toe ? ` L${pt(toe)}` : "")
    );
  }
  return { d: parts.join(" "), head: { cx: j.head[0], cy: j.head[1], r: HEAD_R } };
}

// Blend two numbers, points, or objects of them.
export function mix(a, b, u) {
  if (typeof a === "number") return lerp(a, b, u);
  if (Array.isArray(a)) return a.map((v, i) => mix(v, b[i], u));
  const out = {};
  for (const k in a) out[k] = mix(a[k], b[k], u);
  return out;
}

const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2);

// Value at time t along a list of [time, value] keys, easing between them.
export function at(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, v0] = keys[i];
    const [t1, v1] = keys[i + 1];
    if (t < t1) return mix(v0, v1, ease((t - t0) / (t1 - t0)));
  }
  return keys[keys.length - 1][1];
}

// A point and heading along a cubic bezier.
export function bezier(p0, p1, p2, p3, u) {
  const v = 1 - u;
  const x = v ** 3 * p0[0] + 3 * v * v * u * p1[0] + 3 * v * u * u * p2[0] + u ** 3 * p3[0];
  const y = v ** 3 * p0[1] + 3 * v * v * u * p1[1] + 3 * v * u * u * p2[1] + u ** 3 * p3[1];
  const tx = 3 * v * v * (p1[0] - p0[0]) + 6 * v * u * (p2[0] - p1[0]) + 3 * u * u * (p3[0] - p2[0]);
  const ty = 3 * v * v * (p1[1] - p0[1]) + 6 * v * u * (p2[1] - p1[1]) + 3 * u * u * (p3[1] - p2[1]);
  return { x, y, angle: (Math.atan2(ty, tx) * 180) / Math.PI };
}
