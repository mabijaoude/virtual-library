import { expect, it } from "vitest";
import { FLOWS, streamPoint } from "./fountainFlow";

it("joins both tiers of the bronze fountain and falls inside their coping", () => {
  for (const flow of FLOWS) {
    const [radius, y] = streamPoint(flow, 1);
    expect(radius).toBeLessThan(flow.pool - 0.08);
    expect(y).toBeCloseTo(flow.level, 6);
    expect(streamPoint(flow, 0)[1]).toBe(flow.height);
    expect(streamPoint(flow, 0.95)[1]).toBeGreaterThan(y);
  }
  // The upper spray must clear the central finial as it falls back.
  expect(streamPoint(FLOWS[1], 0.9)[0]).toBeGreaterThan(0.21);
});
