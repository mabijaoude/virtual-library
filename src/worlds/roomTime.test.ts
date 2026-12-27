import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { bearing, rotorAngle } from "./campus";
import { advanceRoomTime, pivotMovement } from "./roomTime";
import { fly, glideGeometry } from "./CoastalFlight";
import { hullPosition, tide, traders } from "./harborTraffic";

describe("Outdoor motion", () => {
  it("holds the scene at the same instant when paused and skips hidden time", () => {
    const time = { value: 14.12 };
    const pose = hullPosition(1, time.value);
    for (let frame = 0; frame < 240; frame++) advanceRoomTime(time, .016, true);
    expect(hullPosition(1, time.value)).toEqual(pose);
    advanceRoomTime(time, 600, false);
    expect(time.value).toBeCloseTo(14.22);
    advanceRoomTime(time, 1 / 60, false);
    expect(time.value).toBeCloseTo(14.22 + 1 / 60);
  });

  it("rotates the museum vanes about their bearing without accumulating drift", () => {
    const root = new THREE.Group();
    root.rotation.x = -Math.PI / 2;
    const rotor = new THREE.Object3D();
    rotor.scale.setScalar(1.358);
    rotor.position.set(-4.73, 15.2, 1.712);
    root.add(rotor);
    const fixed = rotor.worldToLocal(bearing.clone());
    const rest = rotor.localToWorld(new THREE.Vector3(1, 0, 0));
    const turn = pivotMovement(rotor, new THREE.Vector3(0, 1, 0), bearing);
    for (let n = 0; n < 10000; n++) turn(rotorAngle(n / 20));
    expect(rotor.localToWorld(fixed.clone()).distanceTo(bearing)).toBeLessThan(1e-9);
    expect(rotor.localToWorld(new THREE.Vector3(1, 0, 0)).distanceTo(rest)).toBeGreaterThan(.1);
    turn(0);
    expect(rotor.localToWorld(new THREE.Vector3(1, 0, 0)).distanceTo(rest)).toBeLessThan(1e-9);
  });

  it("keeps the entire wet hull below the deck and passing boats in separate lanes", () => {
    let clearance = Infinity, depth = Infinity, deck = Infinity, count = 0;
    for (let step = 0; step < 2200; step++) {
      const t = step / 10;
      const boats = traders.map((_, i) => hullPosition(i, t)).filter(p => Math.hypot(p.x, p.z) < 79);
      count = Math.max(count, boats.length);
      for (const [i, p] of boats.entries()) {
        const surface = tide(p.x, p.z, t);
        depth = Math.min(depth, surface - p.y + .78 * p.scale);
        deck = Math.min(deck, p.y + .24 * p.scale - surface);
        for (const q of boats.slice(i + 1)) {
          clearance = Math.min(clearance, Math.hypot(p.x - q.x, p.z - q.z) - 2.75 * (p.scale + q.scale));
        }
      }
    }
    expect(depth).toBeGreaterThan(.21);
    expect(deck).toBeGreaterThan(.24);
    expect(clearance).toBeGreaterThan(0);
    expect(count).toBeLessThanOrEqual(5);
  });

  it("orients the flight study along its path and keeps the orbit clear of masts", () => {
    const geometry = glideGeometry();
    geometry.computeBoundingBox();
    expect(geometry.boundingBox!.getSize(new THREE.Vector3()).x).toBeCloseTo(1.382);
    expect(Math.max(...geometry.index!.array)).toBeLessThan(geometry.getAttribute("position").count);
    const pose = new THREE.Object3D();
    let height = Infinity, facing = Infinity;
    for (let i = 0; i < 7; i++) for (let t = 0; t < 45; t += .1) {
      fly(pose, i, t, 19, 9.6, 1, 7.3);
      const start = pose.position.clone();
      const heading = new THREE.Vector3(0,0,-1).applyQuaternion(pose.quaternion);
      fly(pose, i, t + .01, 19, 9.6, 1, 7.3);
      facing = Math.min(facing, heading.dot(pose.position.clone().sub(start).normalize()));
      height = Math.min(height, 6.05 + start.y);
    }
    expect(height).toBeGreaterThan(4.7);
    expect(facing).toBeGreaterThan(.91);
    geometry.dispose();
  });
});
