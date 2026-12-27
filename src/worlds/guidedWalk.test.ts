import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { resolvePlanarCollisions } from "../navigation";
import type { Book } from "../types";
import { guidedWalk } from "./guidedWalk";
import { focusPoseForBook } from "./layout";
import { getWorld, WORLDS } from "./registry";
import { insideShelf, shelfCollider, WALK_RADIUS } from "./shelfCollision";

describe.each(WORLDS.map(world => world.id))("%s guided camera", id => {
  const world = getWorld(id);
  const cases = world.bays.map((_, i) => shelfCollider(world, i));
  const entrance = new Vector3(...world.spawn.position);
  function view(bay: number, slot: number) {
    return focusPoseForBook({ placement: { bay, slot, row: 2, height: 0.94, width: 0.17 } } as Book, world);
  }

  it("places the sightseeing stop in an open aisle accessible from the entrance and every case", () => {
    const end = new Vector3(...world.viewpoint.position);
    expect(end.y).toBe(world.motion.floorHeight);
    expect(world.viewpoint.label).toMatch(/^Go to the /);
    expect(cases.some(c => insideShelf(end, c))).toBe(false);
    const { x, z } = end;
    expect(world.obstacles.some(o => x > o.minX - WALK_RADIUS && x < o.maxX + WALK_RADIUS &&
      z > o.minZ - WALK_RADIUS && z < o.maxZ + WALK_RADIUS)).toBe(false);
    const resolved = resolvePlanarCollisions(end, end, world.bounds, [], WALK_RADIUS, world.walkablePolygon);
    expect(Math.hypot(x - resolved.x, z - resolved.z)).toBeLessThan(1e-5);
    for (const from of [entrance, ...cases.map((_, index) => view(index, 6).position)]) {
      expect(guidedWalk(from, end, world, cases).duration).toBeGreaterThan(0);
    }
  });

  it("travels to both ends of each case without passing through scenery", () => {
    const p = new Vector3();
    for (let bay = 0; bay < cases.length; bay++) for (const slot of [0, 13]) {
      const { position } = view(bay, slot);
      const start = entrance.clone();
      const trip = guidedWalk(start, position, world, cases);
      const label = `case ${bay} slot ${slot}`;
      expect(trip.duration, label).toBeGreaterThan(0);
      expect(trip.sample(0, p).distanceTo(entrance), label).toBeLessThan(1e-5);
      for (let step = 0; step <= 96; step++) {
        // Sample into the same position the camera started at.
        trip.sample(trip.duration * step / 96, start);
        const { x, z } = start;
        const resolved = resolvePlanarCollisions(start, start, world.bounds, [], WALK_RADIUS, world.walkablePolygon);
        const blocked = cases.some(c => insideShelf(start, c)) ||
          world.obstacles.some(o => x > o.minX - WALK_RADIUS + 1e-5 && x < o.maxX + WALK_RADIUS - 1e-5 &&
            z > o.minZ - WALK_RADIUS + 1e-5 && z < o.maxZ + WALK_RADIUS - 1e-5);
        if (blocked || Math.hypot(x - resolved.x, z - resolved.z) > 1e-5) {
          throw new Error(`${label} crosses furniture or a boundary at ${x},${z}`);
        }
      }
      expect(start.distanceTo(position), label).toBeLessThan(1e-5);
    }
  });

  it("has an unobstructed view of every spine or scroll, including inside corners", () => {
    const sample = new Vector3();
    for (let bay = 0; bay < cases.length; bay++) for (let slot = 0; slot < 14; slot++) {
      const { position, target } = view(bay, slot);
      for (let step = 0; step <= 60; step++) {
        sample.lerpVectors(position, target, step / 60);
        for (const [i, c] of cases.entries()) {
          if (i === bay) continue;
          const dx = sample.x - c.x, dz = sample.z - c.z;
          const depth = dx * c.sin + dz * c.cos;
          if (Math.abs(dx * c.cos - dz * c.sin) < c.halfWidth - WALK_RADIUS &&
              depth < c.front - WALK_RADIUS && depth > c.back + WALK_RADIUS) {
            throw new Error(`case ${i} blocks ${bay}, slot ${slot}`);
          }
        }
      }
    }
  });
});
