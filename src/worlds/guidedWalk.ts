import { MathUtils, Vector3 } from "three";
import { resolvePlanarCollisions, type PlanarVector } from "../navigation";
import { insideShelf, segmentCrossesBox, WALK_RADIUS, type PlanarBox } from "./shelfCollision";
import type { WorldDefinition } from "./types";

const distance = (a: PlanarVector, b: PlanarVector) => Math.hypot(a.x - b.x, a.z - b.z);

// A visibility graph over the actual fixture corners. Most selections are
// visible from the current aisle and never need to construct the graph.
function route(start: PlanarVector, end: PlanarVector, world: WorldDefinition, boxes: PlanarBox[]) {
  const clear = (a: PlanarVector, b: PlanarVector) => !boxes.some(box => segmentCrossesBox(a, b, box));
  if (clear(start, end)) return [start, end];

  const vertices = [start, end];
  for (const box of boxes) {
    for (const side of [-1, 1]) for (const depth of [box.back - 0.12, box.front + 0.12]) {
      const offset = side * (box.halfWidth + 0.12);
      const p = {
        x: box.x + offset * box.cos + depth * box.sin,
        z: box.z - offset * box.sin + depth * box.cos
      };
      // Each room boundary is convex. Segments between valid corners stay inside.
      const clamped = resolvePlanarCollisions(p, p, world.bounds, [], WALK_RADIUS, world.walkablePolygon);
      if (distance(p, clamped) < 1e-6 && !boxes.some(other => insideShelf(p, other))) vertices.push(p);
    }
  }
  const cost = vertices.map(() => Infinity);
  const previous = vertices.map(() => -1);
  const visited = new Set<number>();
  cost[0] = 0;
  while (true) {
    let i = -1, best = Infinity;
    for (let j = 0; j < vertices.length; j++) {
      if (visited.has(j) || cost[j] === Infinity) continue;
      const estimate = cost[j] + distance(vertices[j], end);
      if (estimate < best) { i = j; best = estimate; }
    }
    if (i < 0) return []; // No continuous path, e.g. a detached annex.
    if (i === 1) break;
    visited.add(i);
    for (let j = 1; j < vertices.length; j++) {
      if (visited.has(j)) continue;
      const next = cost[i] + distance(vertices[i], vertices[j]);
      if (next < cost[j] && clear(vertices[i], vertices[j])) {
        cost[j] = next;
        previous[j] = i;
      }
    }
  }
  const result: PlanarVector[] = [];
  for (let i = 1; i >= 0; i = previous[i]) result.push(vertices[i]);
  return result.reverse();
}

export function guidedWalk(start: Vector3, end: Vector3, world: WorldDefinition, cases: PlanarBox[]) {
  const boxes = world.obstacles.map(({ minX, maxX, minZ, maxZ }) => ({
    x: (minX + maxX) / 2, z: (minZ + maxZ) / 2, sin: 0, cos: 1,
    halfWidth: (maxX - minX) / 2 + WALK_RADIUS,
    back: (minZ - maxZ) / 2 - WALK_RADIUS, front: (maxZ - minZ) / 2 + WALK_RADIUS
  })).concat(cases);
  // Copy the camera position once. It will be mutated by sample each frame.
  const from = start.clone();
  const points = route(from, end, world, boxes);
  const lengths = [0];
  for (let i = 1; i < points.length; i++) lengths.push(lengths[i - 1] + distance(points[i - 1], points[i]));
  const length = lengths[lengths.length - 1];
  const duration = points.length ? MathUtils.clamp(length * 0.073, 0.45, 1.08) : 0;
  const before = new Vector3(), after = new Vector3(), rounded = new Vector3();
  function at(d: number, out: Vector3) {
    let i = 1;
    while (i < points.length - 1 && lengths[i] < d) i++;
    const a = points[i - 1], b = points[i];
    const t = (d - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1);
    return out.set(MathUtils.lerp(a.x, b.x, t), 0, MathUtils.lerp(a.z, b.z, t));
  }
  function sample(seconds: number, out: Vector3) {
    if (seconds >= duration) return out.copy(end);
    const t = MathUtils.smoothstep(seconds, 0, duration);
    const d = length * t;
    at(d, out);
    // Round the turn without sweeping through the object at the inside corner.
    if (points.length > 2) {
      const span = Math.min(0.22, d, length - d);
      at(d - span, before);
      at(d + span, after);
      rounded.copy(before).add(after).multiplyScalar(0.25).addScaledVector(out, 0.5);
      if (!boxes.some(box => insideShelf(rounded, box))) out.copy(rounded);
    }
    out.y = MathUtils.lerp(from.y, end.y, t);
    return out;
  }
  return { sample, duration };
}
