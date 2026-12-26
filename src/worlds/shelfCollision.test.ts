import { describe, expect, it } from "vitest";
import { getWorld, WORLDS } from "./registry";
import { insideShelf, resolveWalkStep, shelfCollider, WALK_RADIUS } from "./shelfCollision";

describe.each(WORLDS.map(world => world.id))("%s bookcase navigation", id => {
  const world = getWorld(id);
  const cases = world.bays.map((_, index) => shelfCollider(world, index));

  it("stops a sustained walk before the case and keeps the aisle open on retreat", () => {
    for (const [index, c] of cases.entries()) {
      const start = { x: c.x + c.sin * 2.2, z: c.z + c.cos * 2.2 };
      let current = start;
      for (let i = 0; i < 36; i++) {
        const proposed = { x: current.x - c.sin * 0.11, z: current.z - c.cos * 0.11 };
        current = resolveWalkStep(current, proposed, world, cases);
        expect(cases.some(other => insideShelf(current, other)), `bay ${index}`).toBe(false);
      }
      const d = (current.x - c.x) * c.sin + (current.z - c.z) * c.cos;
      expect(d, `bay ${index}`).toBeGreaterThanOrEqual(0.615 + WALK_RADIUS - 1e-6);
      // Some architectural walls project farther into the aisle than the case.
      expect(d, `bay ${index}`).toBeLessThan(1.65);
      const away = resolveWalkStep(current, { x: current.x + c.sin * 0.07, z: current.z + c.cos * 0.07 }, world, cases);
      expect(Math.hypot(away.x - current.x, away.z - current.z)).toBeCloseTo(0.07);
    }
  });
});

it("slides along a diagonal case in either direction and protects its ends", () => {
  const world = getWorld("deco");
  const c = shelfCollider(world, 2);
  const point = (x: number, z: number) => ({ x: c.x + x * c.cos + z * c.sin, z: c.z - x * c.sin + z * c.cos });
  expect(Math.abs(c.sin)).toBeCloseTo(Math.SQRT1_2);
  for (const sign of [-1, 1]) {
    const result = resolveWalkStep(point(0, c.front), point(sign * 0.1, c.front - 0.09), world, [c]);
    const expected = point(sign * 0.1, c.front);
    expect(result.x).toBeCloseTo(expected.x, 7);
    expect(result.z).toBeCloseTo(expected.z, 7);
    const end = resolveWalkStep(point(sign * (c.halfWidth + 0.02), 0.52), point(sign * (c.halfWidth - 0.05), 0.48), world, [c]);
    expect(insideShelf(end, c)).toBe(false);
  }
});

it("allows a visitor to leave an annex added around them during import", () => {
  const world = getWorld("modern");
  const annex = shelfCollider(world, world.bays.length);
  let current = { x: annex.x, z: annex.z };
  for (let i = 0; i < 12; i++) {
    current = resolveWalkStep(current, { ...current, z: current.z - 0.1 }, world, [annex]);
  }
  expect(insideShelf(current, annex)).toBe(false);
  expect(current.z).toBeCloseTo(annex.z - 1.2);
});
