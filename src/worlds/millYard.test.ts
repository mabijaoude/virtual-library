import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { carrierStation, millSurfaces, outlets } from "./MillYard";
import { readModel } from "./test/decodedModel";

describe.each(["lite", "cinematic"] as const)("%s mill yard", quality => {
  it("keeps every steam source on a real vessel rim or chimney crown", async () => {
    const { surfaces } = await readModel("foundry", quality);
    const iron = surfaces(n => /^(Ironworks|Copper separators)$/.test(n)).flat();
    for (const [x,y,z,r] of outlets) {
      const rim = iron.filter(p => Math.abs(p.y-y) < .014 && Math.abs(Math.hypot(p.x-x,p.z-z)-r) < .014);
      expect(rim.length, `rim at ${x}, ${y}, ${z}`).toBeGreaterThanOrEqual(8);
    }
  });

  it("seats the moving cars on the rails and stops short of the buffers", async () => {
    const { surfaces } = await readModel("foundry", quality);
    const tracks = surfaces(n => n === "Transfer track").flat();
    const stop = Math.min(...tracks.filter(p => Math.abs(p.x) < 17 && Math.abs(p.z) > 20).map(p => Math.abs(p.z)));
    const top = Math.max(...tracks.filter(p => Math.abs(p.x) < 17 && Math.abs(p.z) > 22).map(p => p.y));
    for (const side of ["West","East"]) {
      const frame = new THREE.Box3().setFromPoints(surfaces(n => n === side + " billet carrier").flat());
      expect(frame.min.y).toBeCloseTo(top, 2);
      let travel = 0;
      for (let n = 0; n < 2400; n++) travel = Math.max(travel, Math.abs(carrierStation(side==="West",n*.05)));
      expect(travel).toBeGreaterThan(18);
      expect(travel + frame.max.z).toBeLessThan(stop - .1);
    }
  });
});

it("moves both carriers in the correct direction when the optimizer shares paint", () => {
  const parent = new THREE.Group();
  parent.rotation.x = Math.PI / 2;
  const paint = new THREE.MeshStandardMaterial({ name: "East billet carrier" });
  const mesh = new THREE.BoxGeometry();
  for (const side of ["East","West"]) {
    const car = new THREE.Mesh(mesh,paint);
    car.name = side + "_billet_carrier";
    parent.add(car);
    const move = millSurfaces(paint, { value: 0 }, car);
    expect(move).toBeDefined();
    for (const t of [0,5,17,100,5]) {
      move?.(t);
      expect(car.getWorldPosition(new THREE.Vector3()).z).toBeCloseTo(carrierStation(side==="West",t), 6);
    }
  }
  mesh.dispose();
  paint.dispose();
});
