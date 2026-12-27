import type { Shelf } from "../types";
import { SHELF_BOARD_BASE_Y, SHELF_ROW_SPACING } from "./layout";
import type { Vector3Tuple, WorldDefinition, WorldId } from "./types";

// Drawer fronts, document boxes and label holders. No decorative book spines:
// everything that looks like a volume in the library must open a real text.
const FINISH: Partial<Record<WorldId, [string, string, string, string]>> = {
  arkship: ["#5d7583", "#394e60", "#e0a663", "#a0c9d6"],
  lunar: ["#bac6c9", "#82929a", "#e8913d", "#415964"],
  foundry: ["#56606b", "#343e4a", "#d39351", "#74b4b5"],
  modern: ["#af9172", "#896f57", "#434b4d", "#eee8dc"],
  heritage: ["#955538", "#743c28", "#e5b65f", "#d8c79c"],
  gothic: ["#6c4840", "#47302f", "#b48b54", "#a99679"],
  renaissance: ["#955c38", "#6b4029", "#c29756", "#dbc695"],
  deco: ["#30564d", "#203f3b", "#e1ae55", "#dac9a1"]
};

export type CasePart = {
  position: Vector3Tuple;
  rotation: Vector3Tuple;
  scale: Vector3Tuple;
  color: string;
};

export function reserveFittings(world: WorldDefinition, shelves: Shelf[]) {
  const parts: CasePart[] = [];
  const finish = FINISH[world.id];
  if (!finish) return parts;
  const [face, shade, metal, label] = finish;
  for (const shelf of shelves) {
    const bay = shelf.bayIndex ?? 0;
    const anchor = world.bays[bay];
    // Omitted occupancy is unknown. Leave all such cases clear.
    if (!anchor || !shelf.occupiedRows || shelf.bookCount == null) continue;
    const capacity = shelf.capacity ?? shelf.rows * shelf.slotsPerRow;
    if (shelf.bookCount >= capacity / 2) continue;
    const { position: [x, y, z], rotationY: yaw, width } = anchor;
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    const bottom = SHELF_BOARD_BASE_Y + (world.id === "gothic" ? 0.06 : 0.0525);
    const add = (u: number, h: number, d: number, w: number, height: number, depth: number, color: string) =>
      parts.push({ position: [x + u*cos + d*sin, y + bottom + h, z - u*sin + d*cos],
        scale: [w, height, depth], rotation: [0, yaw, 0], color });
    if (!shelf.occupiedRows.includes(0)) {
      const count = Math.round(width / 0.83);
      const pitch = (width - 0.04) / count;
      for (let col = 0; col < count; col++) {
        const u = (col - (count - 1) / 2) * pitch;
        for (const row of [0, 1]) {
          const h = 0.21 + row * 0.426;
          add(u, h, -0.016, pitch - 0.02, 0.411, 0.55, (row + col + bay) % 3 ? face : shade);
          add(u, h, 0.267, 0.28, 0.157, 0.024, metal);
          add(u, h + 0.018, 0.282, 0.206, 0.074, 0.01, label);
          add(u, h - 0.056, 0.29, 0.222, 0.028, 0.055, shade);
        }
      }
    }
    if (!shelf.occupiedRows.includes(4)) {
      const base = SHELF_ROW_SPACING * 4;
      const count = 2 + bay % 3;
      const pitch = Math.min(0.85, (width - 0.18) / count);
      for (let i = 0; i < count; i++) {
        const u = (bay % 2 ? 1 : -1) * (width / 2 - 0.08 - pitch * (i + 0.5));
        const h = (i + bay) % 3 ? 0.62 : 0.47;
        add(u, base + h / 2, -0.04, pitch - 0.065, h, 0.51, i % 2 ? shade : face);
        add(u, base + h, -0.04, pitch - 0.03, 0.066, 0.55, i % 2 ? face : shade);
        add(u, base + h * 0.56, 0.219, 0.24, 0.084, 0.018, label);
      }
    }
  }
  return parts;
}
