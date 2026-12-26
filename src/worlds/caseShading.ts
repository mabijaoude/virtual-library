import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RedFormat } from "three";
import { getShelfTop, SHELF_BOARD_BASE_Y, SHELF_ROW_SPACING } from "./layout";
import type { WorldDefinition } from "./types";

// BoxGeometry places the bottom of its front face at v=0. A single small,
// linear occlusion map can describe the return shadows on every backboard.
// The five openings share their actual board positions with ShelfBay.
function occlusion(width: number, height: number, sample: (u: number, v: number) => number) {
  const data = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    data[y * width + x] = Math.round(sample((x + 0.5) / width, (y + 0.5) / height) * 255);
  }
  const texture = new DataTexture(data, width, height, RedFormat);
  texture.generateMipmaps = true;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function caseShading(world: WorldDefinition) {
  const height = getShelfTop(world);
  const edge = (u: number) => 1 - 0.64 * Math.exp(-Math.min(u, 1 - u) * 27);
  const returnShadow = (above: number, below: number) =>
    (1 - 0.78 * Math.exp(-above * 5.2)) * (1 - 0.69 * Math.exp(-below * 10));
  const backing = occlusion(128, 256, (u, v) => {
    const y = v * height;
    const row = Math.min(4, Math.max(0, Math.floor((y - SHELF_BOARD_BASE_Y) / SHELF_ROW_SPACING)));
    const floor = SHELF_BOARD_BASE_Y + row * SHELF_ROW_SPACING;
    const roof = row === 4 ? height : floor + SHELF_ROW_SPACING;
    return edge(u) * returnShadow(Math.max(0, roof - y - 0.045), Math.max(0, y - floor - 0.045));
  });
  const panel = occlusion(64, 32, (u, v) => edge(u) * returnShadow(1 - v, v));
  const drawers = occlusion(64, 32, (u, v) =>
    (1 - 0.38 * Math.exp(-Math.min(u, 1 - u) * 36)) * (1 - 0.48 * Math.exp(-Math.min(v, 1 - v) * 15)));
  return { backing, panel, drawers };
}
