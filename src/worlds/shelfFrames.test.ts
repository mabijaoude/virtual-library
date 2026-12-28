import { describe, expect, it } from "vitest";
import { Matrix4, Quaternion, Euler, Vector3 } from "three";
import type { Shelf } from "../types";
import { WORLDS } from "./registry";
import { getShelfKitDimensions, getShelfTop, SHELF_BOARD_BASE_Y, SHELF_ROW_SPACING } from "./layout";
import { scrollFrames, shelfFrames, usesOccupiedShelfBackPanel } from "./shelfFrames";

describe.each(WORLDS.filter(room => room.displayArtifact !== "scroll"))("$id casework", world => {
  const shelves: Shelf[] = world.bays.map((_, bayIndex) => ({
    id: String(bayIndex), label: "Notes", sectionId: "general", sectionLabel: "General",
    bayIndex, rows: 5, slotsPerRow: 14, bookCount: bayIndex % 2, occupiedRows: bayIndex % 2 ? [0] : []
  }));
  const parts = shelfFrames(world, shelves);
  it("keeps the boards and uprights on the authored bay axes, including oblique cases", () => {
    expect(parts.boards).toHaveLength(6 * shelves.length);
    expect(parts.uprights).toHaveLength(2 * shelves.length);
    world.bays.forEach(({ position, width, rotationY }, i) => {
      const inverse = new Matrix4().makeRotationY(rotationY).setPosition(...position).invert();
      const kit = getShelfKitDimensions(world, width);
      const local = (part: typeof parts.boards[number]) => new Vector3(...part.position).applyMatrix4(inverse);
      for (let row = 0; row < 6; row++) {
        const board = parts.boards[6 * i + row];
        const y = row < 5 ? SHELF_BOARD_BASE_Y + row * SHELF_ROW_SPACING : getShelfTop(world);
        expect(local(board).distanceTo(new Vector3(0, y, 0))).toBeLessThan(1e-6);
        expect(board.scale[0]).toBeCloseTo(kit.boardWidth);
        const normal = new Vector3(0, 0, 1).applyQuaternion(new Quaternion().setFromEuler(new Euler(...board.rotation)));
        expect(normal.transformDirection(inverse).z).toBeCloseTo(1);
      }
      expect(local(parts.uprights[2 * i]).x).toBeCloseTo(-kit.uprightCenter);
      expect(local(parts.uprights[2 * i + 1]).x).toBeCloseTo(kit.uprightCenter);
    });
  });

  it("only batches empty caps and preserves the backing rules when shelves fill", () => {
    const count = shelves.length, filled = Math.floor(count / 2);
    const variable = usesOccupiedShelfBackPanel(world.id);
    expect(parts.backs).toHaveLength(variable ? filled : count);
    expect(parts.panels).toHaveLength(variable ? 5 * filled : 0);
    expect(parts.edges).toHaveLength(6 * parts.backs.length);
    expect(parts.caps).toHaveLength(count - filled);
    const full = shelfFrames(world, shelves.map(s => ({ ...s, occupiedRows: [0, 1, 2, 3, 4], bookCount: 70 })));
    expect(full.caps).toHaveLength(0);
    expect(full.backs).toHaveLength(count);
    expect(full.boards).toEqual(parts.boards);
  });
});

it("batches the Alexandria brass and cedar without losing a scroll cell or catalogue label", () => {
  const world = WORLDS.find(w => w.id === "alexandria")!;
  const shelves = world.bays.map((_, bayIndex) => ({
    id: String(bayIndex), label: "Catalogue " + bayIndex, authorRange: "A – K",
    sectionId: "general", sectionLabel: "General", bayIndex, rows: 5, slotsPerRow: 14, bookCount: 2
  }));
  const parts = scrollFrames(world, shelves);
  const count = shelves.length;
  expect(parts.backs).toHaveLength(count);
  expect(parts.brass).toHaveLength(13 * count);
  expect(parts.cases).toHaveLength(4 * count);
  expect(parts.plates).toHaveLength(count);
  for (const [i, bay] of parts.bays.entries()) {
    expect(bay.cells).toHaveLength(4 * 70);
    expect(bay.lettering).toMatchObject({ label: shelves[i].label, secondary: "A – K", height: .54 });
    const peer = parts.bays.find(other => other.anchor.width === bay.anchor.width);
    expect(peer?.cells).toBe(bay.cells);
    expect(parts.plates[i].rotation[1]).toBeCloseTo(world.bays[i].rotationY);
  }
});
