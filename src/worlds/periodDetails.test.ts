import { describe, expect, it } from "vitest";
import { Box3, Vector3 } from "three";
import { GOTHIC_LECTERN } from "./gothicPlan";
import { readModel } from "./test/decodedModel";

describe.each(["lite","cinematic"])("period furniture in the %s models", tier => {
  it("rests the book and its support inside the lectern collision footprint", async () => {
    const { surfaces } = await readModel("gothic", tier);
    const { x, z, radius, height } = GOTHIC_LECTERN;
    const clearance = new Box3(new Vector3(x-radius,-.003,z-radius),new Vector3(x+radius,height,z+radius));
    for (const name of ["Lectern joinery","Ruled vellum","Celestial charts"]) {
      const points = surfaces(n => n === name).flat();
      expect(points.length, name).toBeGreaterThan(160);
      const box = new Box3().setFromPoints(points);
      expect(clearance.containsBox(box),name).toBe(true);
      if (name === "Lectern joinery") expect(box.min.y).toBeCloseTo(0,2);
      else expect(box.min.y).toBeGreaterThan(.63);
    }
  });

  it("holds the elm billets behind the iron guard and above the coals", async () => {
    const { surfaces } = await readModel("heritage",tier);
    // The ash bed and cold coals share the charred wood material.
    // Isolate the billets above the iron supports at y=.67.
    const elm = surfaces(n => n === "Charred elm").flat().filter(p => p.y > .67);
    expect(elm.length).toBeGreaterThan(120);
    const bounds = new Box3().setFromPoints(elm);
    expect(bounds.min.z).toBeGreaterThan(-9.675);
    expect(bounds.max.z).toBeLessThan(-9.269);
    expect(bounds.min.y).toBeLessThan(.713);
    expect(bounds.max.x - bounds.min.x).toBeGreaterThan(1.79);
    expect(bounds.max.y).toBeLessThan(1.05);
    const embers = new Box3().setFromPoints(surfaces(n => n === "Ember bed").flat());
    expect(embers.min.y).toBeLessThan(.52);
    expect(embers.max.y).toBeGreaterThan(.91);
  });
});
