import type { BayAnchor, WorldDefinition } from "./types";

export function getBayAnchor(world: WorldDefinition, bay: number): BayAnchor {
  const authored = world.bays[bay];
  if (authored) return authored;
  const overflow = bay - world.bays.length;
  const { origin, direction, spacing, rotationY } = world.expansion;
  return {
    position: [origin[0] + direction[0] * spacing * overflow, origin[1], origin[2] + direction[2] * spacing * overflow],
    rotationY,
    width: 4
  };
}

export function getShelfKitDimensions(world: WorldDefinition, width: number) {
  const highTech = world.id === "modern" || world.id === "foundry" || world.id === "lunar" || world.id === "arkship";
  const shelfDepth = world.id === "modern" ? 0.66 : world.id === "lunar" ? 0.7 : world.id === "foundry" || world.id === "arkship" ? 0.76 : 0.82;
  const uprightWidth = highTech ? 0.14 : 0.2;
  const uprightCenter = width / 2 + 0.14;
  const boardWidth = 2 * (uprightCenter - uprightWidth / 2) + 0.012;
  return { highTech, shelfDepth, uprightWidth, uprightCenter, boardWidth, trimWidth: boardWidth - 0.035 };
}
