import { describe, expect, it } from "vitest";
import { harborRig } from "./harborRig";

describe("Alexandrian harbor", () => {
  it("keeps both keels submerged at maximum heave with lit sails above the parapet", () => {
    const rig = harborRig("#e7d3a4");
    rig.computeBoundingBox();
    const { min, max } = rig.boundingBox!;
    for (const [height, scale] of [[-0.72, 1.1], [-0.84, 0.75]]) {
      expect(height + 0.045 + min.y * scale).toBeLessThan(-1.15);
      expect(height - 0.045 + max.y * scale).toBeGreaterThan(1.04);
    }
    const normals = rig.getAttribute("normal");
    expect(normals.count).toBe(rig.getAttribute("color").count);
    const lengths = Array.from({ length: normals.count }, (_, i) =>
      Math.hypot(normals.getX(i), normals.getY(i), normals.getZ(i)));
    expect(Math.min(...lengths)).toBeCloseTo(1);
    rig.dispose();
  });
});
