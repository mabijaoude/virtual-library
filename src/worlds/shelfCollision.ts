import { resolvePlanarCollisions, type PlanarVector } from "../navigation";
import { getBayAnchor, getShelfKitDimensions } from "./bays";
import { SCROLL_BAY_DESIGN } from "./scrollBay";
import type { WorldDefinition } from "./types";

export const WALK_RADIUS = 0.32;

// Each case has its own normal. A world-aligned box would close the diagonal
// aisles in the octagonal room. Cache the rotation and clearances per layout.
export function shelfCollider(world: WorldDefinition, bayIndex: number) {
  const { position, rotationY, width } = getBayAnchor(world, bayIndex);
  const { shelfDepth } = getShelfKitDimensions(world, width);
  const scroll = world.displayArtifact === "scroll";
  const { outerCenterZ, outerDepth, frontTrimZ } = SCROLL_BAY_DESIGN;
  return {
    x: position[0], z: position[2],
    sin: Math.sin(rotationY), cos: Math.cos(rotationY),
    halfWidth: (width + (scroll ? 0.65 : 0.62)) / 2 + WALK_RADIUS,
    back: (scroll ? outerCenterZ - outerDepth / 2 : -shelfDepth / 2 - 0.105) - WALK_RADIUS,
    // The furthest spine sits at 0.37 + half of a 0.43 m book + 3 cm of trim.
    front: (scroll ? frontTrimZ + 0.025 : 0.615) + WALK_RADIUS
  };
}

export type PlanarBox = ReturnType<typeof shelfCollider>;
const EPSILON = 1e-6;

function along(point: PlanarVector, c: PlanarBox) {
  return (point.x - c.x) * c.cos - (point.z - c.z) * c.sin;
}

function across(point: PlanarVector, c: PlanarBox) {
  return (point.x - c.x) * c.sin + (point.z - c.z) * c.cos;
}

export function insideShelf(point: PlanarVector, c: PlanarBox) {
  if (Math.abs(along(point, c)) >= c.halfWidth - EPSILON) return false;
  const depth = across(point, c);
  return depth > c.back + EPSILON && depth < c.front - EPSILON;
}

// Clip the segment against the case in shelf coordinates. The viewing ray
// needs only a little clearance for trim, unlike the player's body.
export function shelfBlocksView(start: PlanarVector, end: PlanarVector, c: PlanarBox) {
  return segmentCrossesBox(start, end, c, WALK_RADIUS - 0.045);
}

export function segmentCrossesBox(start: PlanarVector, end: PlanarVector, c: PlanarBox, inset = EPSILON) {
  let enter = 0, exit = 1;
  function intersect(a: number, b: number, min: number, max: number) {
    if (Math.abs(b - a) < EPSILON) return a >= min && a <= max;
    const t1 = (min - a) / (b - a), t2 = (max - a) / (b - a);
    enter = Math.max(enter, Math.min(t1, t2));
    exit = Math.min(exit, Math.max(t1, t2));
    return enter <= exit;
  }
  return intersect(along(start, c), along(end, c), -c.halfWidth + inset, c.halfWidth - inset)
    && intersect(across(start, c), across(end, c), c.back + inset, c.front - inset);
}

export function resolveWalkStep(current: PlanarVector, proposed: PlanarVector, world: WorldDefinition, cases: PlanarBox[]) {
  const next = resolvePlanarCollisions(current, proposed, world.bounds, world.obstacles, WALK_RADIUS, world.walkablePolygon);
  for (const c of cases) {
    if (!insideShelf(next, c)) continue;
    // A new annex can appear around a stationary visitor during an import.
    // Let them walk back out without teleporting them to a different aisle.
    if (insideShelf(current, c)) continue;
    const depth = across(current, c);
    const side = depth > c.back + EPSILON && depth < c.front - EPSILON;
    const correction = side
      ? Math.sign(along(current, c)) * c.halfWidth - along(next, c)
      : (depth >= c.front - EPSILON ? c.front : c.back) - across(next, c);
    const slide = {
      x: next.x + correction * (side ? c.cos : c.sin),
      z: next.z + correction * (side ? -c.sin : c.cos)
    };
    // Recheck both the room and its neighbours at tight corners.
    const safe = resolvePlanarCollisions(current, slide, world.bounds, world.obstacles, WALK_RADIUS, world.walkablePolygon);
    if (cases.some(other => insideShelf(safe, other) && !insideShelf(current, other))) return current;
    return safe;
  }
  return next;
}
