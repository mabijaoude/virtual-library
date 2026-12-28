import { describe, expect, it } from "vitest";
import { InstancedMesh } from "three";
import { bookGeometry } from "./bookGeometry";
import { CollectionMotion } from "./collectionMotion";

describe("shelf rendering", () => {
  it("indexes the same triangles, including the bevels, normals and leather UV seams", () => {
    const original = bookGeometry(false);
    const indexed = bookGeometry(true);
    const expanded = indexed.toNonIndexed();
    expect(indexed.index?.count).toBe(original.getAttribute("position").count);
    expect(indexed.getAttribute("position").count).toBeLessThan(original.getAttribute("position").count / 4);
    for (const key of ["position", "normal", "uv"]) {
      expect(expanded.getAttribute(key).array).toEqual(original.getAttribute(key).array);
    }
    original.dispose();
    indexed.dispose();
    expanded.dispose();
  });

  it("initializes the complete row then updates only the moving entries, including selection at rest", () => {
    const motion = new CollectionMotion(500);
    const covers = new InstancedMesh(undefined, undefined, 500);
    motion.begin();
    for (let i = 0; i < 500; i++) expect(motion.update(i, 0, false, .016)).toBe(true);
    motion.upload(covers);
    expect(covers.instanceMatrix.updateRanges).toEqual([{ start: 0, count: 8000 }]);
    covers.instanceMatrix.clearUpdateRanges();
    expect(motion.active).toBe(false);
    motion.begin();
    expect(motion.update(5, 0, false, .016)).toBe(false);
    expect(motion.update(363, 0, true, .016)).toBe(true);
    motion.upload(covers);
    expect(covers.instanceMatrix.updateRanges).toEqual([{ start: 363 * 16, count: 16 }]);
    expect(motion.update(363, 0, false, .016)).toBe(true);
    covers.dispose();
  });

  it("updates both ends of a scroll and the correct label page, then stops at the target", () => {
    const motion = new CollectionMotion(500);
    const rollers = new InstancedMesh(undefined, undefined, 1000);
    const firstPage = new InstancedMesh(undefined, undefined, 256);
    const lastPage = new InstancedMesh(undefined, undefined, 244);
    motion.begin();
    motion.update(278, .2, false, .016);
    motion.upload(rollers, 2);
    motion.upload(firstPage);
    motion.upload(lastPage, 1, 256);
    expect(rollers.instanceMatrix.updateRanges).toEqual([{ start: 278 * 32, count: 32 }]);
    expect(firstPage.instanceMatrix.version).toBe(0);
    expect(lastPage.instanceMatrix.updateRanges).toEqual([{ start: 22 * 16, count: 16 }]);
    for (let i = 0; i < 80 && motion.active; i++) {
      motion.begin();
      motion.update(278, .2, false, .016);
    }
    expect(motion.offsets[278]).toBe(.2);
    expect(motion.active).toBe(false);
    expect(motion.update(278, .2, false, .016)).toBe(false);
    rollers.dispose();
    firstPage.dispose();
    lastPage.dispose();
  });
});
