import * as THREE from "three";
import { readModel } from "./test/decodedModel";
import { COURIER_CROSSING, COURIER_PERIOD, courierPose, planetPosition, promenadeSurfaces } from "./starboard";
import { describe, expect, it } from "vitest";
import { ARKSHIP_EXTERIOR_DESIGN, createStarField } from "./SpaceExteriors";

describe("Arkship observation sky", () => {
  it.each(Object.entries(ARKSHIP_EXTERIOR_DESIGN.starCount))("covers oblique and elevated window views in %s", (_, count) => {
    const { geometry } = createStarField(24112079, count, false);
    try {
      const p = geometry.getAttribute("position");
      const sectors = Array.from({ length: 6 }, () => [0, 0, 0]);
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const azimuth = Math.atan2(x, -z);
        const elevation = Math.atan2(y, Math.hypot(x, z));
        // Six horizontal views, each with below/level/above-eye coverage.
        if (Math.abs(elevation) < Math.PI / 3) {
          const column = Math.min(5, Math.floor((azimuth + Math.PI / 2) / (Math.PI / 6)));
          const row = elevation < -.2 ? 0 : elevation > .2 ? 2 : 1;
          sectors[column][row]++;
        }
        expect(Math.hypot(x, y, z)).toBeLessThan(900);
        expect(Math.hypot(x, y, z)).toBeGreaterThan(300);
      }
      expect(p.count).toBe(count);
      for (const sector of sectors) for (const stars of sector) expect(stars).toBeGreaterThan(8);
    } finally { geometry.dispose(); }
  });
});

describe("Promenade navigation", () => {
  it("leaves the planet astern on one continuous course", () => {
    const { planetPassSeconds, planetStartPhase } = ARKSHIP_EXTERIOR_DESIGN;
    const p = planetPosition(0, planetPassSeconds, planetStartPhase, new THREE.Vector3());
    const next = new THREE.Vector3();
    let maximum = 0;
    for (let i = 1; i <= 30000; i++) {
      planetPosition(i / 30, planetPassSeconds, planetStartPhase, next);
      maximum = Math.max(maximum, p.distanceTo(next));
      if (next.x >= p.x || next.z >= p.z) throw new Error("Planet reversed course");
      p.copy(next);
    }
    expect(maximum).toBeLessThan(.06);
    expect(p.x).toBeLessThan(-900);
  });

  it("moves the courier without moving fittings with a shared finish", () => {
    const finish = new THREE.MeshStandardMaterial({ name: "Optical guides" });
    const guide = new THREE.Mesh();
    guide.name = "Optical_guides";
    const ship = new THREE.Mesh();
    ship.name = "Courier_ceramic";
    ship.position.set(38, 9, 0);
    expect(promenadeSurfaces(finish, { value: 0 }, guide)).toBeUndefined();
    const move = promenadeSurfaces(finish.clone(), { value: 0 }, ship);
    expect(move).toBeTypeOf("function");
    move?.(COURIER_CROSSING);
    expect(ship.position.x).toBeCloseTo(88);
    expect(ship.position.z).toBeCloseTo(0);
    expect(guide.position.length()).toBe(0);
    expect(finish.fog).toBe(true);
  });

  it.each(["lite", "cinematic"] as const)("keeps the %s courier above the hull and resets it beyond the far plane", async quality => {
    const { surfaces } = await readModel("arkship", quality);
    const parts = surfaces(name => name.startsWith("Courier "));
    expect(parts.length).toBe(quality === "lite" ? 6 : 7);
    expect(surfaces(name => name === "Courier plume")).toHaveLength(1);
    expect(surfaces(name => name.startsWith("Tender "))).toHaveLength(0);
    const local = new THREE.Box3().setFromPoints(parts.flat()).translate(new THREE.Vector3(-38, -9, 0));
    const pose = new THREE.Matrix4();
    const envelope = new THREE.Box3();
    for (let t = 0; t < COURIER_PERIOD; t += .1) envelope.union(local.clone().applyMatrix4(courierPose(t, pose)));
    expect(envelope.min.x).toBeGreaterThan(25);
    const reset = COURIER_CROSSING + COURIER_PERIOD / 2;
    expect(local.clone().applyMatrix4(courierPose(reset - .01, pose)).min.z).toBeGreaterThan(920);
    expect(local.clone().applyMatrix4(courierPose(reset, pose)).max.z).toBeLessThan(-920);
    const before = new THREE.Vector3().setFromMatrixPosition(courierPose(COURIER_CROSSING - 1, pose));
    const after = new THREE.Vector3().setFromMatrixPosition(courierPose(COURIER_CROSSING + 1, pose));
    const axis = new THREE.Vector3(0, 0, 1).transformDirection(pose);
    expect(after.sub(before).normalize().dot(axis)).toBeCloseTo(1, 6);
  });
});
