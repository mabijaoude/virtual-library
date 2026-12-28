import { MathUtils, type InstancedMesh } from "three";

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

  upload(mesh: InstancedMesh | null, copies = 1, pageStart = 0) {
    if (!mesh) return;
    const start = Math.max(0, this.first - pageStart) * copies;
    const end = Math.min(mesh.count, (this.last + 1 - pageStart) * copies);
    if (end <= start) return;
    const matrices = mesh.instanceMatrix;
    matrices.addUpdateRange(16 * start, 16 * (end - start));
    matrices.needsUpdate = true;
  }
}
