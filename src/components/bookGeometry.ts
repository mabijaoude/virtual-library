import type { BufferGeometry } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

let template: BufferGeometry | undefined;

// A rounded cover repeats each corner for adjacent triangles. Index the
// complete position/normal/UV tuple once for a populated collection, then
// let each room dispose its own geometry. The starter book skips that cost.
export function bookGeometry(populated: boolean) {
  const makeCover = () => new RoundedBoxGeometry(1, 1, 1, 3, .08);
  if (!populated) return makeCover();
  if (!template) {
    const source = makeCover();
    template = mergeVertices(source, 1e-7);
    source.dispose();
  }
  return template.clone();
}
