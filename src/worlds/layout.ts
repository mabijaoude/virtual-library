import * as THREE from "three";
import type { Book, ShelfPlacement } from "../types";
import type { WorldDefinition } from "./types";
import { getBayAnchor } from "./bays";
import { insideShelf, shelfBlocksView, shelfCollider, WALK_RADIUS } from "./shelfCollision";
import { GOTHIC_FIXTURES } from "./gothicPlan";

export type ResolvedBookTransform = {
  position: THREE.Vector3;
  rotationY: number;
  front: THREE.Vector3;
  width: number;
};

export const SHELF_ROW_SPACING = 1.02;
export const SHELF_BOARD_BASE_Y = 0.38;
export const SHELF_BOOK_BASE_Y = 0.48;
export const SHELF_TOP_CLEARANCE = 0.18;
export const SCROLL_CELL_BASE_Y = 0.78;
export const SCROLL_CELL_SPACING = 1.02;

export { getBayAnchor, getShelfKitDimensions } from "./bays";

export function getShelfTop(_world: WorldDefinition) {
  return SHELF_BOARD_BASE_Y + SHELF_ROW_SPACING * 5 + SHELF_TOP_CLEARANCE;
}

export function resolveBookTransform(placement: ShelfPlacement, world: WorldDefinition): ResolvedBookTransform {
  const anchor = getBayAnchor(world, placement.bay);
  const slotSpacing = anchor.width / 16;
  const localX = -(13 * slotSpacing) / 2 + placement.slot * slotSpacing;
  const scroll = world.displayArtifact === "scroll";
  const localY = scroll
    ? SCROLL_CELL_BASE_Y + placement.row * SCROLL_CELL_SPACING
    : SHELF_BOOK_BASE_Y + placement.row * SHELF_ROW_SPACING + placement.height / 2;
  const localZ = scroll ? 0.34 : 0.37;
  const sin = Math.sin(anchor.rotationY);
  const cos = Math.cos(anchor.rotationY);
  return {
    position: new THREE.Vector3(anchor.position[0] + localX * cos + localZ * sin, localY, anchor.position[2] - localX * sin + localZ * cos),
    rotationY: anchor.rotationY,
    // Leave room for the slight spine lean and the selected-book lift.
    width: Math.min(placement.width, slotSpacing - 0.035),
    front: new THREE.Vector3(sin, 0, cos)
  };
}

const gothicSightlines = GOTHIC_FIXTURES.map(({ x, z, radius, height }) => {
  const extent = radius + 0.055;
  return new THREE.Box3(new THREE.Vector3(x - extent, 0, z - extent), new THREE.Vector3(x + extent, height, z + extent));
});

const casesByRoom = new WeakMap<WorldDefinition, ReturnType<typeof shelfCollider>[]>();

function clearShelfView(world: WorldDefinition, bay: number, target: THREE.Vector3, front: THREE.Vector3, distance: number) {
  let cases = casesByRoom.get(world);
  if (!cases) {
    cases = world.bays.map((_, index) => shelfCollider(world, index));
    casesByRoom.set(world, cases);
  }
  const tangent = new THREE.Vector3(front.z, 0, -front.x);
  const candidate = new THREE.Vector3(), ray = new THREE.Ray(), hit = new THREE.Vector3();
  // Prefer a square view. At inside corners a neighbouring case can obscure
  // the end book even when the camera itself clears the woodwork.
  for (let step = 0; step <= 16; step++) {
    for (const sign of step ? [-1, 1] : [1]) {
      candidate.copy(target).addScaledVector(front, distance).addScaledVector(tangent, step * sign * 0.1);
      const { x, z } = candidate;
      if (x < world.bounds.minX + WALK_RADIUS || x > world.bounds.maxX - WALK_RADIUS ||
          z < world.bounds.minZ + WALK_RADIUS || z > world.bounds.maxZ - WALK_RADIUS) continue;
      if (world.obstacles.some(o => x > o.minX - WALK_RADIUS && x < o.maxX + WALK_RADIUS &&
          z > o.minZ - WALK_RADIUS && z < o.maxZ + WALK_RADIUS)) continue;
      if (cases.some((c, index) => index !== bay && (insideShelf(candidate, c) || shelfBlocksView(candidate, target, c)))) continue;
      if (world.id !== "gothic") return candidate;
      ray.origin.copy(candidate);
      ray.direction.subVectors(target, candidate).normalize();
      const distanceSq = candidate.distanceToSquared(target);
      if (!gothicSightlines.some(box => ray.intersectBox(box, hit) && hit.distanceToSquared(candidate) < distanceSq)) {
        return candidate;
      }
    }
  }
  return target.clone().addScaledVector(front, 1.4);
}

export function focusPoseForBook(book: Book, world: WorldDefinition) {
  const transform = resolveBookTransform(book.placement, world);
  const target = transform.position.clone().add(new THREE.Vector3(0, 0.03, 0));
  const baseDistance = world.displayArtifact === "scroll"
    ? 2.15
    : THREE.MathUtils.clamp(2.05 + book.placement.height * 0.34, 2.28, 2.52);
  const architectureClearance = world.id === "foundry" ? 0.28 : 0;
  const distance = world.id === "gothic" ? 2.84 : baseDistance + architectureClearance;
  const position = clearShelfView(world, book.placement.bay, target, transform.front, distance);

  // Guided shelf views are inspection poses, so the camera rises to the row
  // instead of looking up from walking height. This keeps every spine square.
  position.y = target.y;
  return { position, target };
}
