import { Sphere, type Object3D, type Raycaster } from "three";
import type { Book } from "../types";
import { resolveBookTransform } from "../worlds/layout";
import type { WorldDefinition } from "../worlds/types";

// Keep the first two cases in one draw to avoid fragmenting small libraries.
// Larger collections still share a single spine atlas. Only the expensive
// 3D pieces split at bay boundaries. The manifest stays in catalogue order.
const BATCH_THRESHOLD = 140;

export function shelfBatches<T>(source: Book[], world: WorldDefinition, makeRefs: () => T) {
  const split = source.length >= BATCH_THRESHOLD;
  const books = split ? source.slice().sort((a, b) => a.placement.bay - b.placement.bay) : source;
  const transforms = books.map(book => resolveBookTransform(book.placement, world));
  const bookIds = books.map(book => book.id);
  const batches = [];
  for (let start = 0; start < books.length;) {
    let end = books.length;
    if (split) {
      end = start + 1;
      while (end < books.length && books[end].placement.bay === books[start].placement.bay) end++;
    }
    // Use full dimensions even when a selected instance is hidden. Computing
    // bounds from its tiny temporary scale can make a returning book vanish.
    const bounds = new Sphere().setFromPoints(transforms.slice(start, end).map(t => t.position));
    let radius = .9; // scroll, projecting handles and hover travel
    for (let i = start; i < end; i++) {
      const { width, height, depth } = books[i].placement;
      radius = Math.max(radius, Math.hypot(width, height, depth) / 2 + .2);
    }
    bounds.radius += radius;
    const selection = { bookIndexOffset: start, bookIds };
    batches.push({ start, count: end - start, bounds, refs: makeRefs(), selection });
    start = end;
  }
  const slots = new Array<typeof batches[number]>(books.length);
  for (const batch of batches) slots.fill(batch, batch.start, batch.start + batch.count);
  const allBounds = new Sphere();
  for (const batch of batches) allBounds.union(batch.bounds);
  return { books, transforms, bookIds, batches, slots, allBounds };
}

// The reticle uses the same selectable geometry as a tap, including scroll
// tags. Avoid raycasting the architecture, foliage and every moving prop.
export function reticleBookId(scene: Object3D, ray: Raycaster): string | undefined {
  const targets: Object3D[] = [];
  scene.traverseVisible(object => {
    if (object.userData.bookIds || object.userData.bookId) targets.push(object);
  });
  const hit = ray.intersectObjects(targets, false)[0];
  if (!hit) return;
  const { bookIds, bookIndexOffset = 0, bookId } = hit.object.userData;
  return bookId ?? (hit.instanceId !== undefined ? bookIds?.[bookIndexOffset + hit.instanceId] : undefined);
}
