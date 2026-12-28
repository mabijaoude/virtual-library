import type { Shelf } from "../types";
import { getBayAnchor, getShelfKitDimensions, getShelfTop, SCROLL_CELL_BASE_Y, SCROLL_CELL_SPACING, SHELF_BOARD_BASE_Y, SHELF_ROW_SPACING } from "./layout";
import { SCROLL_BAY_DESIGN } from "./scrollBay";
import type { BayAnchor, WorldDefinition } from "./types";

export function usesOccupiedShelfBackPanel(worldId: WorldDefinition["id"]) {
  return worldId === "lunar" || worldId === "arkship";
}

export function usesPersistentShelfBackPanel(worldId: WorldDefinition["id"]) {
  return worldId !== "alexandria" && !usesOccupiedShelfBackPanel(worldId);
}

type Triple = [number, number, number];
type FramePart = { position: Triple; scale: Triple; rotation: Triple };

function placeInBay({ position: [x, y, z], rotationY }: BayAnchor) {
  const cos = Math.cos(rotationY), sin = Math.sin(rotationY);
  return (parts: FramePart[], [u, v, w]: Triple, scale: Triple) => parts.push({
    position: [x + u * cos + w * sin, y + v, z + w * cos - u * sin],
    rotation: [0, rotationY, 0], scale
  });
}

// Share each structural finish across the room. Only the small collection of
// boards and trim is batched here. Books, drawers and inscriptions retain
// their own selection, culling and occupancy rules.
export function shelfFrames(world: WorldDefinition, shelves: Shelf[]) {
  const boards: FramePart[] = [], backs: FramePart[] = [], panels: FramePart[] = [];
  const uprights: FramePart[] = [], edges: FramePart[] = [], lights: FramePart[] = [];
  const bases: FramePart[] = [], caps: FramePart[] = [], strips: FramePart[] = [];
  const top = getShelfTop(world);
  const levels = Array.from({ length: 5 }, (_, i) => SHELF_BOARD_BASE_Y + i * SHELF_ROW_SPACING);
  const persistent = usesPersistentShelfBackPanel(world.id);
  const litCap = ["modern", "deco", "foundry"].includes(world.id);
  for (const shelf of shelves) {
    const anchor = getBayAnchor(world, shelf.bayIndex ?? 0);
    const { width } = anchor;
    const { highTech, shelfDepth: depth, uprightCenter, uprightWidth, boardWidth, trimWidth } = getShelfKitDimensions(world, width);
    const occupied = Boolean(shelf.occupiedRows?.length);
    const put = placeInBay(anchor);
    put(bases, [0, .18, 0], [width + .62, .28, depth + .2]);
    if (!occupied) {
      put(caps, [0, top + .12, 0], [width + .66, .18, .78]);
      if (litCap) put(strips, [0, top + .23, .4], [width - .18, .025, .025]);
    }
    for (const side of [-1, 1]) {
      put(uprights, [side * uprightCenter, top / 2, -.04], [uprightWidth, top + .18, depth + .12]);
    }
    if (persistent || occupied) put(backs, [0, top / 2, -depth / 2 - .055], [boardWidth, top, .1]);
    if (!persistent && occupied) {
      for (const level of levels) put(panels, [0, level + .51, -depth / 2 - .002], [boardWidth - .18, .82, .028]);
    }
    for (const level of [...levels, top]) {
      put(boards, [0, level, 0], [boardWidth, world.id === "gothic" ? .12 : .105, depth]);
      if (persistent || occupied) put(edges, [0, level + .037, depth / 2 + .028], [trimWidth, .07, .055]);
      if ((highTech || litCap) && level !== levels[0]) put(lights, [0, level - .068, depth / 2 + .018], [trimWidth - .3, .018, .025]);
    }
  }
  return { boards, backs, panels, uprights, edges, lights, bases, caps, strips };
}

export function balanceScrollPlaqueLabel(label: string, targetLineLength = 30) {
  const words = label.trim().split(/\s+/).filter(Boolean);
  if (label.length <= targetLineLength || words.length < 2) return label.trim();
  let bestIndex = 1;
  let bestDelta = Number.POSITIVE_INFINITY;
  for (let index = 1; index < words.length; index += 1) {
    const first = words.slice(0, index).join(" ");
    const second = words.slice(index).join(" ");
    const overflow = Math.max(0, first.length - targetLineLength) + Math.max(0, second.length - targetLineLength);
    const delta = Math.abs(first.length - second.length) + overflow * 5;
    if (delta < bestDelta) {
      bestDelta = delta;
      bestIndex = index;
    }
  }
  return `${words.slice(0, bestIndex).join(" ")}\n${words.slice(bestIndex).join(" ")}`;
}

function diamondGrid(width: number) {
  const slotSpacing = width / 16;
  const halfX = slotSpacing * 0.49;
  const halfY = 0.43;
  const edgeLength = Math.hypot(halfX, halfY);
  const edgeAngle = Math.atan2(halfY, halfX);
  const transforms: FramePart[] = [];
  for (let row = 0; row < 5; row += 1) {
    const centerY = SCROLL_CELL_BASE_Y + row * SCROLL_CELL_SPACING;
    for (let slot = 0; slot < 14; slot += 1) {
      const centerX = -(13 * slotSpacing) / 2 + slot * slotSpacing;
      transforms.push(
        { position: [centerX - halfX / 2, centerY + halfY / 2, SCROLL_BAY_DESIGN.slotDividerCenterZ], scale: [edgeLength, 0.028, SCROLL_BAY_DESIGN.slotDividerDepth], rotation: [0, 0, edgeAngle] },
        { position: [centerX + halfX / 2, centerY + halfY / 2, SCROLL_BAY_DESIGN.slotDividerCenterZ], scale: [edgeLength, 0.028, SCROLL_BAY_DESIGN.slotDividerDepth], rotation: [0, 0, -edgeAngle] },
        { position: [centerX - halfX / 2, centerY - halfY / 2, SCROLL_BAY_DESIGN.slotDividerCenterZ], scale: [edgeLength, 0.028, SCROLL_BAY_DESIGN.slotDividerDepth], rotation: [0, 0, -edgeAngle] },
        { position: [centerX + halfX / 2, centerY - halfY / 2, SCROLL_BAY_DESIGN.slotDividerCenterZ], scale: [edgeLength, 0.028, SCROLL_BAY_DESIGN.slotDividerDepth], rotation: [0, 0, edgeAngle] }
      );
    }
  }
  return transforms;
}

// Keep the deep diamond cells local so a single bay can be culled. Equal
// widths share a layout, and the much lighter shell and brass trim batch
// across the whole hall.
export function scrollFrames(world: WorldDefinition, shelves: Shelf[]) {
  const { outerCenterZ: center, outerDepth: depth, rearPanelZ, rearPanelDepth, frontTrimZ: front } = SCROLL_BAY_DESIGN;
  const top = getShelfTop(world) - .08;
  const backs: FramePart[] = [], cases: FramePart[] = [], brass: FramePart[] = [];
  const headers: FramePart[] = [], rails: FramePart[] = [], plates: FramePart[] = [], strips: FramePart[] = [];
  const dividers = new Map<number, FramePart[]>();
  const bays = shelves.map(shelf => {
    const anchor = getBayAnchor(world, shelf.bayIndex ?? 0);
    const { width } = anchor;
    const put = placeInBay(anchor);
    let cells = dividers.get(width);
    if (!cells) {
      cells = diamondGrid(width);
      dividers.set(width, cells);
    }
    put(backs, [0, top / 2, rearPanelZ], [width + .35, top, rearPanelDepth]);
    put(cases, [0, .2, center], [width + .65, .32, depth]);
    put(cases, [0, top, center], [width + .68, .28, depth]);
    put(brass, [0, .43, front], [width + .3, .045, .05]);
    put(brass, [0, top - .13, front], [width + .3, .045, .05]);
    for (const side of [-1, 1]) {
      put(cases, [side * (width / 2 + .2), top / 2, center], [.28, top + .2, depth]);
      put(brass, [side * (width / 2 + .06), top / 2, front], [.04, top - .35, .05]);
    }
    for (let i = 0; i < 9; i++) {
      put(brass, [-width / 2 + .28 + i * (width - .56) / 8, top + .205, front - .03], [.11, .13, .075]);
    }
    put(headers, [0, top + .35, center], [width + .38, .42, depth - .1]);
    put(rails, [0, top + .14, front], [width + .54, .052, .09]);
    const primary = shelf.label || shelf.sectionLabel;
    const secondary = shelf.authorRange && shelf.authorRange !== primary ? shelf.authorRange : undefined;
    const label = balanceScrollPlaqueLabel(primary, 28);
    const wrapped = label.includes("\n");
    const height = secondary ? (wrapped ? .64 : .54) : wrapped ? .53 : .44;
    const plateWidth = width + .02;
    const offset = secondary ? (wrapped ? .085 : .075) : 0;
    const size = Math.max(.13, Math.min(.19, width / Math.max(23, primary.length * .49)));
    put(plates, [0, top + .23, .62], [plateWidth, height, .075]);
    put(strips, [0, top + .265 - height / 2, .668], [plateWidth - .16, .035, .025]);
    return { anchor, id: shelf.id, cells, lettering: { label, secondary, size, offset, height, width: plateWidth } };
  });
  return { backs, cases, brass, headers, rails, plates, strips, bays, top };
}
