import { describe, expect, it } from "vitest";
import { harborRig } from "./harborRig";

describe("Alexandrian harbor", () => {
  it.each([false,true])("keeps the keel submerged and the sail above the parapet (moored %s)", moored => {
    const rig = harborRig("#e7d3a4", "#a34b33", moored);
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
    const coords = rig.getAttribute("position"), wind = rig.getAttribute("wind");
    // The cargo, rails and steering oars must follow the boat as a rigid
    // assembly. Only the canvas above them receives wind deformation.
    let loaded = 0;
    for (let i=0; i<coords.count; i++) {
      if (coords.getY(i) < .89 && wind.getX(i) !== -1) throw new Error("Loose deck fitting");
      if (coords.getY(i) > .58 && coords.getY(i) < .88 && Math.abs(Math.abs(coords.getX(i))-1.21)<.19) loaded++;
    }
    expect(loaded>0).toBe(moored);
    rig.dispose();
  });
});
