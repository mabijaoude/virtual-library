import * as THREE from "three";

type Point = [number, number, number];

// A moving coastal trader. Model the sheer, sail camber and stays in the
// boat's own frame so the whole rig rolls together in a single draw.
export function harborRig(linen: string) {
  const vertices: number[] = [], colors: number[] = [];
  const pigment = new THREE.Color();
  function panel(a: Point, b: Point, c: Point, d: Point, color: string) {
    vertices.push(...a, ...b, ...c, ...a, ...c, ...d);
    pigment.set(color);
    for (let k = 0; k < 6; k++) colors.push(pigment.r, pigment.g, pigment.b);
  }
  function spar(from: Point, to: Point, radius: number, color = "#492e21") {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
    const direction = b.clone().sub(a).normalize();
    const side = direction.clone().cross(new THREE.Vector3(0, 0, 1)).normalize().multiplyScalar(radius);
    const up = side.clone().cross(direction);
    for (const [p, q] of [[side, up], [up, side.clone().negate()], [side.clone().negate(), up.clone().negate()], [up.clone().negate(), side]]) {
      panel(a.clone().add(p).toArray(), b.clone().add(p).toArray(), b.clone().add(q).toArray(), a.clone().add(q).toArray(), color);
    }
  }
  const courses = [
    [-0.78, 0.02], [-0.44, 0.48], [-0.08, 0.64], [0.09, 0.69], [0.16, 0.7], [0.24, 0.67]
  ];
  function plank(t: number, course: number, side: number): Point {
    const [height, breadth] = courses[course];
    return [2.64 * t * (1 + (height - 0.24) * 0.25), height + t ** 4 * (0.54 - 0.19 * t), side * breadth * (1.02 - t * t)];
  }
  for (let i = -10; i < 10; i++) {
    const a = i / 10, b = (i + 1) / 10;
    for (const sign of [-1, 1]) {
      ["#43261c", "#76381e", "#253d48", "#dfa154", "#7b2f21"].forEach((color, j) =>
        panel(plank(a, j, sign), plank(b, j, sign), plank(b, j + 1, sign), plank(a, j + 1, sign), color));
    }
    panel(plank(a, 5, -1), plank(b, 5, -1), plank(b, 5, 1), plank(a, 5, 1), "#9e673b");
  }
  spar([-2.58, 0.91, 0], [-2.74, 1.37, 0], 0.07);
  spar([0, 0.22, 0], [0, 3.55, 0], 0.062);
  for (const side of [-1, 1]) spar([side * 2.5, side < 0 ? 0.87 : 0.54, 0], [0, 3.46, 0], 0.013);
  // The yard is braced across the wind. Reef bands follow the curved linen.
  function cloth(u: number, v: number): Point {
    const x = u * (1.48 - 0.17 * v);
    const fullness = (1 - u * u) * Math.sin(Math.PI * v);
    return [x + fullness * 0.12, 1.03 + 2.16 * v + u * 0.11 + 0.12 * (1 - u * u) * (1 - v),
      0.12 - x * 0.51 + fullness * 0.48];
  }
  for (let i = -8; i < 8; i++) for (let j = 0; j < 12; j++) {
    const u = i / 8, v = j / 12, s = u + 1 / 8, t = v + 1 / 12;
    panel(cloth(u, v), cloth(s, v), cloth(s, t), cloth(u, t), j === 1 || j === 10 ? "#a34b33" : linen);
  }
  spar(cloth(-1.14, 1), cloth(1.14, 1), 0.045);
  for (const side of [-1, 1]) {
    spar([0, 3.5, 0], cloth(side, 1), 0.013);
    spar(cloth(side, 0), [side * 2, 0.43, 0], 0.014);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}
