import { expect, it } from "vitest";
import { MODULE, PINION, SPACING, WHEEL, pinionPhase, toothOutline } from "./foundryDrive";

it("fits the two bearings and puts the small wheels half a tooth out of phase", () => {
  expect(SPACING).toBeCloseTo(1.697333, 5);
  for (const a of [0, 0.12, 1.75, Math.PI, 5.6]) {
    expect(a * WHEEL + pinionPhase(a) * PINION).toBeCloseTo(Math.PI, 7);
  }
});

it("allows tip clearance on both gears and keeps the main teeth inside the dial", () => {
  const radii = (n: number) => toothOutline(n).map(([x,y]) => Math.hypot(x,y));
  const main = radii(WHEEL), pinion = radii(PINION);
  expect(Math.max(...main)).toBeLessThan(1.49);
  for (const [a,b] of [[main,pinion], [pinion,main]]) {
    expect(SPACING - Math.max(...a) - Math.min(...b)).toBeCloseTo(0.24 * MODULE, 6);
    expect(Math.max(...a) + Math.max(...b)).toBeGreaterThan(SPACING);
  }
});
