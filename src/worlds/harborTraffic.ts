export const SEA_LEVEL = -1.15;

// Shared with the surface vertex shader. Keep height and slope in metres.
const waves = [
  [0.64, 0.49, 1.57, 0.066],
  [-0.85, 1.4, 2.37, 0.037],
  [1.87, -1.2, 2.84, 0.017]
];
export const waterDisplacement = waves.map(([x, z, speed, height]) =>
  `sin(dot(point, vec2(${x}, ${z})) - time * ${speed}) * ${height}`
).join(" + ");

export function tide(x: number, z: number, t: number) {
  let h = SEA_LEVEL;
  for (const [dx, dz, speed, height] of waves) h += height * Math.sin(dx * x + dz * z - speed * t);
  return h;
}

// Two shipping lanes loop beyond the back of the cyclorama. Both the
// collision envelope and the view down the middle are independent of tier.
const QUAY_BERTH = { scale: 1.1, linen: "#f2dfb7", band: "#a34b33", lane: 0, phase: 0, rate: 0 };
export const traders = [QUAY_BERTH, ...[1, -1].flatMap(lane =>
  ["#f1e1bd", "#c48556", "#e3c387", "#ede5ca"].map((linen, index) => ({
    scale: (lane > 0 ? 1.04 : 0.88) + 0.075 * index,
    linen, lane, band: lane > 0 ? "#216061" : "#bd8545", rate: lane > 0 ? 0.032 : -0.039,
    phase: index * Math.PI / 2 + (lane > 0 ? -0.18 : 0.36)
  })))];

export function hullPosition(index: number, t: number) {
  const { lane, rate, phase, scale } = traders[index];
  const angle = phase + rate * t;
  const a = Math.sin(angle), b = Math.cos(angle);
  // Concentric ellipses preserve separation through the turns at the horizon.
  const radius = lane > 0 ? 64 : 51;
  const depth = lane > 0 ? 48 : 38;
  const x = lane ? radius * a : 1.12 + 0.088 * Math.sin(t * 0.79);
  const z = lane ? -77 + depth * b : -18.75 + 0.118 * Math.sin(t * 0.55);
  const heading = lane ? Math.atan2(lane * depth * a, lane * radius * b) : 0.108 + 0.033 * Math.sin(t * 0.47);
  const dx = Math.cos(heading), dz = -Math.sin(heading);
  const height = (along: number, across: number) =>
    tide(x + scale * (dx * along - dz * across), z + scale * (dz * along + dx * across), t);
  const bow = height(2, 0), stern = height(-2, 0);
  return {
    x, z, heading, scale,
    y: (bow + stern + height(0, 0) * 2) / 4 + 0.31 * scale,
    pitch: Math.atan2(bow - stern, scale * 4),
    roll: Math.atan2(height(0, -0.6) - height(0, 0.6), scale * 1.8) + Math.sin(t * 1.14 + phase) * 0.014
  };
}
