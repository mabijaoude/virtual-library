import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { clockHand, dialSeconds } from "./salon";
import { readModel } from "./test/decodedModel";

describe("Metropolitan reading room clock", () => {
  it("uses the viewer's local time on a twelve-hour dial", () => {
    expect(dialSeconds(new Date(2026,1,1,12,0,0))).toBe(0);
    expect(dialSeconds(new Date(2026,1,1,15,15,15,500))).toBeCloseTo(11715.5);
  });

  it.each(["lite","cinematic"])("gives every %s face three anchored hands, moving clockwise", async tier => {
    const { surfaces } = await readModel("deco", tier);
    const pivot = new THREE.Vector3(0,2.294,0);
    for (let face=0; face<4; face++) {
      const a = face * Math.PI/2;
      const outward = new THREE.Vector3(Math.sin(a),0,Math.cos(a));
      const right = new THREE.Vector3(Math.cos(a),0,-Math.sin(a));
      const hands = [["hour",10800],["minute",900],["second",15]] as const;
      let previous = .955;
      for (const [kind, quarter] of hands) {
        const name = `Salon ${kind} ${face}`;
        const parts = surfaces(n => n === name);
        expect(parts,name).toHaveLength(1);
        const points = parts[0];
        const depth = points.map(p => p.dot(outward));
        expect(Math.min(...depth),name).toBeGreaterThan(previous);
        previous = Math.max(...depth);
        expect(previous).toBeLessThan(1.01);
        const mesh = new THREE.Mesh();
        mesh.name = name.replaceAll(" ","_");
        const move = clockHand(mesh)!;
        const tip = points.reduce((a,b) => a.y>b.y?a:b);
        const height = tip.y - pivot.y;
        expect(height).toBeGreaterThan(.18);
        move(quarter);
        const atThree = tip.clone().applyMatrix4(mesh.matrix).sub(pivot);
        expect(atThree.dot(right)).toBeCloseTo(height,3);
        expect(atThree.dot(outward)).toBeCloseTo(tip.dot(outward),3);
        move(quarter*4);
        expect(tip.clone().applyMatrix4(mesh.matrix).distanceTo(tip)).toBeLessThan(1e-5);
      }
    }
  });
});
