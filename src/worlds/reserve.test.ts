import { describe, expect, it } from "vitest";
import { getWorld, WORLDS } from "./registry";
import { getShelfKitDimensions } from "./shared";
import { SHELF_BOARD_BASE_Y, SHELF_ROW_SPACING } from "./layout";
import { reserveFittings } from "./reserve";

it("uses the case capacity or derives it from its rows when omitted", () => {
  const world = getWorld("heritage");
  const shelf = { id: "one", label: "Reference", sectionId: "general", sectionLabel: "General",
    bayIndex: 0, rows: 5, slotsPerRow: 10, occupiedRows: [1, 2, 3] };
  expect(reserveFittings(world, [{ ...shelf, bookCount: 24 }]).length).toBeGreaterThan(0);
  expect(reserveFittings(world, [{ ...shelf, bookCount: 25 }])).toEqual([]);
  expect(reserveFittings(world, [{ ...shelf, capacity: 45, bookCount: 22 }]).length).toBeGreaterThan(0);
  expect(reserveFittings(world, [{ ...shelf, capacity: 45, bookCount: 23 }])).toEqual([]);
});

describe.each(WORLDS)("$label reserve fittings", (world) => {
  it("clears only the half-full case, even when the same three rows are occupied", () => {
    const shelf = { id: "one", label: "Reference", sectionId: "general", sectionLabel: "General",
      bayIndex: 0, rows: 5, slotsPerRow: 14, capacity: 70, bookCount: 34, occupiedRows: [1, 2, 3] };
    const neighbor = { ...shelf, id: "two", bayIndex: 1 };
    const below = reserveFittings(world, [shelf]);
    expect(below.length > 0).toBe(world.displayArtifact !== "scroll");
    const remaining = reserveFittings(world, [neighbor]);
    for (const bookCount of [35, 36, 42]) {
      expect(reserveFittings(world, [{ ...shelf, bookCount }, neighbor])).toEqual(remaining);
    }
    expect(reserveFittings(world, [shelf, neighbor])).toEqual([...below, ...remaining]);
  });

  it("never decorates an occupied row or a case with unknown occupancy", () => {
    for (let bayIndex = 0; bayIndex < world.bays.length; bayIndex++) {
      const shelf = { id: String(bayIndex), label: "Reference", sectionId: "general", sectionLabel: "General",
        bayIndex, rows: 5, slotsPerRow: 14, bookCount: 3 };
      expect(reserveFittings(world, [shelf])).toEqual([]);
      expect(reserveFittings(world, [{ ...shelf, occupiedRows: [0, 1, 2, 3, 4] }])).toEqual([]);
      const parts = reserveFittings(world, [{ ...shelf, occupiedRows: [1, 2, 3] }]);
      const low = reserveFittings(world, [{ ...shelf, occupiedRows: [4] }]);
      const high = reserveFittings(world, [{ ...shelf, occupiedRows: [0] }]);
      expect(parts).toEqual([...low, ...high]);
      if (world.id === "alexandria") {
        expect(parts).toEqual([]);
        continue;
      }
      expect(low.length).toBeGreaterThan(0);
      expect(high.length).toBeGreaterThan(0);
      // IDs on a drawer or box should not change when the other row fills.
      const slips = parts.filter(p => p.detail>0).map(p => p.detail);
      expect(slips.length).toBe(2*Math.round(world.bays[bayIndex].width/.83) + 2+bayIndex%3);
      expect(new Set(slips).size).toBe(slips.length);
      expect(slips.every(id => Math.floor((id-1)/16) === bayIndex)).toBe(true);
      const { position, rotationY, width } = world.bays[bayIndex];
      const { shelfDepth, boardWidth } = getShelfKitDimensions(world, width);
      for (const [row, set] of [[0, low], [4, high]] as const) {
        const start = SHELF_BOARD_BASE_Y + row * SHELF_ROW_SPACING;
        for (const part of set) {
          const x = part.position[0] - position[0], z = part.position[2] - position[2];
          const u = x * Math.cos(rotationY) - z * Math.sin(rotationY);
          const d = x * Math.sin(rotationY) + z * Math.cos(rotationY);
          expect(Math.abs(u) + part.scale[0] / 2).toBeLessThan(boardWidth / 2);
          expect(Math.abs(d) + part.scale[2] / 2).toBeLessThan(shelfDepth / 2);
          expect(part.position[1] - part.scale[1] / 2).toBeGreaterThanOrEqual(start + 0.051);
          expect(part.position[1] + part.scale[1] / 2).toBeLessThan(start + SHELF_ROW_SPACING - 0.06);
        }
      }
    }
  });
});
