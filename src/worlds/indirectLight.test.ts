import { describe, expect, it } from "vitest";
import { Vector3 } from "three";
import { WORLDS } from "./registry";
import { roomProbe } from "./indirectLight";

describe.each(WORLDS)("$id bounce light", room => {
  it.each(["lite", "balanced", "cinematic"] as const)("keeps %s indirect illumination finite on all sides", quality => {
    const { sh } = roomProbe(room, quality);
    const directions = Array.from({ length: 128 }, (_, i) =>
      new Vector3().setFromSphericalCoords(1, Math.acos((i + .5) / 64 - 1), i * 2.4));
    const values = directions.flatMap(normal => sh.getIrradianceAt(normal, new Vector3()).toArray());
    expect(Math.min(...values)).toBeGreaterThan(0);
    expect(Math.max(...values)).toBeLessThan(1.9);
  });
});
