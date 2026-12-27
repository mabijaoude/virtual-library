import * as THREE from "three";
import { readModel } from "./test/decodedModel";
import { planetPosition, satellitePosition, tenderPose, tenderSurfaces } from "./starboard";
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
  it("stays continuous across the former wrap and keeps the satellite beyond the rings", () => {
    const { planetPassSeconds, planetStartPhase } = ARKSHIP_EXTERIOR_DESIGN;
    const p = planetPosition(0, planetPassSeconds, planetStartPhase, new THREE.Vector3());
    const next = new THREE.Vector3(), moon = new THREE.Vector3();
    let maximum = 0, clearance = Infinity;
    for (let i = 1; i <= 30000; i++) {
      const t = i/30;
      planetPosition(t,planetPassSeconds,planetStartPhase,next);
      maximum = Math.max(maximum, p.distanceTo(next));
      clearance = Math.min(clearance,satellitePosition(t,moon).length()-30-2.3);
      p.copy(next);
    }
    expect(maximum).toBeLessThan(.031);
    expect(clearance).toBeGreaterThan(3);
    expect(satellitePosition(0,moon).distanceTo(satellitePosition(132,next))).toBeLessThan(1e-9);
  });

  it("keeps the tender latches aboard when packed with stationary optical guides", () => {
    const finish = new THREE.MeshStandardMaterial({ name: "Optical guides" });
    const guide = new THREE.Mesh();
    guide.name = "Optical_guides";
    const latch = new THREE.Mesh();
    latch.name = "Tender_latches";
    latch.position.set(38,9,0);
    expect(tenderSurfaces(finish, { value: 0 }, guide)).toBeUndefined();
    const move = tenderSurfaces(finish.clone(), { value: 0 }, latch);
    expect(move).toBeTypeOf("function");
    move?.(10.6);
    expect(latch.position.x).toBeCloseTo(33.1);
    expect(guide.position.length()).toBe(0);
    expect(finish.fog).toBe(true);
  });

  it.each(["lite","cinematic"] as const)("preserves the %s tender assembly and clears the hull for a full pass", async quality => {
    const { surfaces } = await readModel("arkship",quality);
    const parts = surfaces(name => name.startsWith("Tender "));
    expect(parts.length).toBe(quality === "lite" ? 5 : 6);
    const berth = new THREE.Vector3(38,9,0);
    const local = new THREE.Box3().setFromPoints(parts.flat()).translate(berth.negate());
    const angles = new THREE.Euler(), pose = new THREE.Matrix4(), envelope = new THREE.Box3();
    for (let t=0;t<104;t+=.1) envelope.union(local.clone().applyMatrix4(tenderPose(t,pose,angles)));
    expect(envelope.min.x).toBeGreaterThan(28);
    expect(envelope.max.x).toBeLessThan(55);
    expect(envelope.min.z).toBeLessThan(-26);
    expect(envelope.max.z).toBeGreaterThan(26);
    const front = tenderPose(0,pose,angles).toArray();
    const lap = tenderPose(104,pose,angles).toArray();
    front.forEach((entry,i)=>expect(lap[i]).toBeCloseTo(entry,8));
  });
});
