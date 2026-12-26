import { expect, it } from "vitest";
import { caseShading } from "./caseShading";
import { getShelfTop, SHELF_BOARD_BASE_Y, SHELF_ROW_SPACING } from "./layout";
import { getWorld } from "./registry";

it("aligns soft contact shadows with all five physical shelf openings", () => {
  const world = getWorld("modern");
  const maps = caseShading(world);
  const { data, width, height } = maps.backing.image;
  if (!data) throw new Error("Missing backboard shading");
  const sample = (y: number, x = 0.5) => data[Math.floor(y / getShelfTop(world) * height) * width + Math.floor(x * width)];
  for (let i = 0; i < 5; i++) {
    const board = SHELF_BOARD_BASE_Y + i * SHELF_ROW_SPACING;
    const center = sample(board + 0.5);
    expect(center).toBeGreaterThan(200);
    expect(sample(board + 0.06)).toBeLessThan(center / 2);
    expect(sample(board + 0.5, 0.01)).toBeLessThan(center * 0.6);
  }
  const bytes = Object.values(maps).reduce((n, map) => n + (map.image.data?.byteLength ?? Infinity), 0);
  expect(bytes).toBeLessThan(40000);
  Object.values(maps).forEach(map => map.dispose());
});
