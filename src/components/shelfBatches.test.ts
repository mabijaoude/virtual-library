import { BoxGeometry, InstancedMesh, Matrix4, Mesh, Raycaster, Scene, Vector3 } from "three";
import { describe, expect, it, vi } from "vitest";
import type { Book } from "../types";
import { getWorld } from "../worlds/registry";
import { CollectionMotion, packedOffsets } from "./collectionMotion";
import { reticleBookId, shelfBatches } from "./shelfBatches";

function collection(count: number) {
  return Array.from({ length: count }, (_, i) => ({
    id: String(i),
    placement: {
      bay: i % 9, row: Math.floor(i / 126), slot: Math.floor(i / 9) % 14,
      width: .1, height: .72, depth: .47
    }
  } as Book));
}

describe("collection batches", () => {
  it("retains one draw for a small collection and never reorders the manifest", () => {
    const books = collection(32);
    const result = shelfBatches(books, getWorld("modern"), () => null);
    expect(result.books).toBe(books);
    expect(result.batches).toHaveLength(1);
  });

  it.each(["alexandria", "gothic", "deco"] as const)("keeps all displaced %s items inside their own bay", world => {
    const source = collection(496);
    const { books, transforms, batches, slots, allBounds } = shelfBatches(source, getWorld(world), () => null);
    expect(source[1].id).toBe("1");
    expect(batches).toHaveLength(9);
    expect(new Set(books).size).toBe(source.length);
    const ok = books.every((book, index) => {
      const { start, count, selection, bounds } = slots[index];
      const local = index - start;
      const { position, front } = transforms[index];
      const tip = position.clone().addScaledVector(front, .58);
      tip.y -= .5;
      return local >= 0 && local < count && selection.bookIds[selection.bookIndexOffset + local] === book.id
        && bounds.containsPoint(tip) && allBounds.containsPoint(tip);
    });
    expect(ok).toBe(true);
  });

  it("uses the visible reticle target and its label page offset without hitting the rest of the world", () => {
    const scene = new Scene();
    const room = new Mesh(new BoxGeometry());
    room.raycast = vi.fn();
    const tags = new InstancedMesh(new BoxGeometry(), undefined, 2);
    tags.setMatrixAt(0, new Matrix4().makeTranslation(5, 0, -2));
    tags.setMatrixAt(1, new Matrix4().makeTranslation(0, 0, -2));
    tags.userData = { bookIndexOffset: 70, bookIds: collection(140).map(book => book.id) };
    scene.add(room, tags);
    const ray = new Raycaster(new Vector3(), new Vector3(0, 0, -1));
    expect(reticleBookId(scene, ray)).toBe("71");
    tags.visible = false;
    expect(reticleBookId(scene, ray)).toBeUndefined();
    expect(room.raycast).not.toHaveBeenCalled();
    tags.dispose();
    tags.geometry.dispose();
    room.geometry.dispose();
  });

  it("packs optional rings and coalesces multiple changes while their bay is outside the view", () => {
    const offsets = packedOffsets([1, 0, 0, 1, 0, 1, 0, 0, 1], Boolean);
    expect([...offsets]).toEqual([0, 1, 1, 1, 2, 2, 3, 3, 3, 4]);
    const motion = new CollectionMotion(9);
    const rings = new InstancedMesh(undefined, undefined, 4);
    for (const index of [0, 1, 2, 4, 6, 7, 8]) {
      motion.begin();
      motion.update(index, 0, false, .016);
      motion.upload(rings, 2, 2, offsets);
    }
    expect(rings.instanceMatrix.version).toBe(0);
    for (const index of [5, 3]) {
      motion.begin();
      motion.update(index, 0, false, .016);
      motion.upload(rings, 2, 2, offsets);
    }
    expect(rings.instanceMatrix.updateRanges).toEqual([{ start: 0, count: 64 }]);
    rings.dispose();
  });
});
