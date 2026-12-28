import { MathUtils, type InstancedMesh } from "three";

// Each entry is the number of matching items BEFORE that slot. The last
// entry gives the total, and any contiguous shelf span maps to a span of
// compact instances even when neither endpoint has the optional detail.
export function packedOffsets<T>(items: T[], present: (item: T) => boolean) {
  const offsets = new Uint32Array(items.length + 1);
  items.forEach((item, index) => { offsets[index + 1] = offsets[index] + Number(present(item)); });
  return offsets;
}

// Shelf order is also the pointer hit index. Keep it stable and update the
// changed span of each instance buffer, even for multi-part scrolls and
// labels that live on different atlas pages.
export class CollectionMotion {
  readonly offsets: Float64Array;
  private readonly hidden: Uint8Array;
  private first = Infinity;
  private last = -1;
  active = true;

  constructor(count: number) {
    this.offsets = new Float64Array(count);
    this.hidden = new Uint8Array(count).fill(2); // Unwritten, including newly mounted labels.
  }

  begin() {
    this.first = Infinity;
    this.last = -1;
    this.active = false;
  }

  update(index: number, target: number, hidden: boolean, delta: number) {
    const previous = this.offsets[index];
    if (previous === target && this.hidden[index] === +hidden) return false;
    const next = MathUtils.damp(previous, target, 10, delta);
    this.offsets[index] = Math.abs(target - next) < .0001 ? target : next;
    if (this.offsets[index] !== target) this.active = true;
    this.hidden[index] = +hidden;
    this.first = Math.min(this.first, index);
    this.last = Math.max(this.last, index);
    return true;
  }

  upload(mesh: InstancedMesh | null, copies = 1, pageStart = 0, offsets?: Uint32Array) {
    if (!mesh || this.last < pageStart) return;
    const base = offsets ? offsets[pageStart] : pageStart;
    const first = offsets ? offsets[this.first] : this.first;
    const limit = offsets ? offsets[this.last + 1] : this.last + 1;
    const start = Math.max(0, first - base) * copies;
    const end = Math.min(mesh.count, (limit - base) * copies);
    if (end <= start) return;
    const matrices = mesh.instanceMatrix;
    // A culled bay can accumulate updates before the next GPU upload.
    // Keep one pending span and include any earlier unrendered changes.
    const pending = matrices.updateRanges[0];
    if (pending) {
      const high = Math.max(pending.start + pending.count, end * 16);
      pending.start = Math.min(pending.start, start * 16);
      pending.count = high - pending.start;
    } else {
      matrices.addUpdateRange(16 * start, 16 * (end - start));
    }
    matrices.needsUpdate = true;
  }
}
