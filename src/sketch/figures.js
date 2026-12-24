// The site's stick figures, as SVG path data. Same proportions as the canvas
// figures in PracticeSection: the hips are the origin, y grows downward, and
// the floor is at y = 7. `face` is 1 (looking right) or -1 (looking left) for
// the side-on poses. Each pose returns { d, head: [x, y] }; the head is drawn
// separately as a white-filled circle so it hides whatever passes behind it.

const crossedLegs = "M0,0 L-15,4 L5,7 M0,0 L15,4 L-5,7";
const spine = "M0,0 Q0.5,-12 0,-22";
const handsOnKnees = "M0,-19 Q-10,-11 -12,1 M0,-19 Q10,-11 12,1";

export const HEAD_R = 7;

export const poses = {
  // cross-legged, hands on knees
  crossed: () => ({ d: `${crossedLegs} ${spine} ${handsOnKnees}`, head: [0, -30] }),

  // cross-legged, hands together in the lap
  lap: () => ({
    d: `${crossedLegs} ${spine} M0,-19 Q-12,-10 -2,-3 M0,-19 Q12,-10 2,-3`,
    head: [0, -30],
  }),

  // cross-legged on a cushion
  cushion: () => ({
    d:
      "M0,-3 L-15,1 L5,4 M0,-3 L15,1 L-5,4 M0,-3 Q0.5,-15 0,-25 " +
      "M0,-22 Q-10,-14 -12,-2 M0,-22 Q10,-14 12,-2 " +
      "M-14,7 C-13,3 13,3 14,7 C13,11 -13,11 -14,7",
    head: [0, -33],
  }),

  // sitting back on the heels, hands on the thighs
  kneel: (f = 1) => ({
    d: `M0,-1 L${13 * f},4 L${-5 * f},6.5 M0,-1 Q0.4,-13 0,-23 M0,-20 Q${8 * f},-11 ${8 * f},1`,
    head: [0, -30],
  }),

  // legs out in front, sitting upright, hands on the thighs
  long: (f = 1) => ({
    d: `M0,3 Q${11 * f},0.5 ${23 * f},4.5 L${24.5 * f},0.5 M0,3 Q${-1.5 * f},-9 0,-19 M0,-16 Q${3 * f},-7 ${10 * f},0`,
    head: [0, -27],
  }),

  // legs out, leaning back on something, a book held up in both hands
  read: (f = 1) => ({
    d:
      `M0,3 Q${11 * f},0.5 ${23 * f},4.5 L${24.5 * f},0.5 ` +
      `M0,3 Q${-2.5 * f},-8 ${-2 * f},-19 ` +
      `M${-2 * f},-16 Q${4 * f},-9 ${10 * f},-12.5 ` +
      `M${8 * f},-19 l${5 * f},8.5 l${2.6 * f},-1.5 l${-5 * f},-8.5 z`,
    head: [-2.5 * f, -27.5],
  }),

  // standing, arms by the sides
  stand: () => ({
    d: "M0,-22 L-4.5,7 M0,-22 L4.5,7 M0,-22 Q0.5,-34 0,-44 M0,-41 Q-7,-32 -7.5,-22 M0,-41 Q7,-32 7.5,-22",
    head: [0, -52],
  }),

  // standing, one arm reaching up and forward
  reach: (f = 1) => ({
    d: `M0,-22 L-4.5,7 M0,-22 L4.5,7 M0,-22 Q0.5,-34 0,-44 M0,-41 Q${-6 * f},-32 ${-6 * f},-22 M0,-41 Q${8 * f},-45 ${15 * f},-51`,
    head: [0, -52],
  }),

  // mid-stride, leaning a little into the step
  walk: (f = 1) => ({
    d:
      `M0,-22 L${-8.5 * f},6 M0,-22 Q${5 * f},-12 ${9 * f},5.5 L${13 * f},6 ` +
      `M0,-22 Q${1.5 * f},-33 ${3 * f},-44 ` +
      `M${3 * f},-41 Q${-3 * f},-34 ${-7 * f},-27 M${3 * f},-41 Q${9 * f},-35 ${11.5 * f},-28`,
    head: [4.5 * f, -52],
  }),
};

// Place a pose in a drawing: where the hips go, how big, which way it faces.
export function figure(pose, { x = 0, y = 0, scale = 1, face = 1 } = {}) {
  const { d, head } = poses[pose](face);
  return {
    d,
    transform: `translate(${x} ${y}) scale(${scale})`,
    head: { cx: x + head[0] * scale, cy: y + head[1] * scale, r: HEAD_R * scale },
    strokeWidth: 1.9,
  };
}
