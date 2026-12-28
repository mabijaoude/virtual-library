import { afterEach, expect, it, vi } from "vitest";
import { beginRoomPerformance, finishRoomPerformance, recordRoomStage } from "./performance";

afterEach(() => vi.unstubAllGlobals());

it("counts preloads before React mounts only on the initial arrival", () => {
  let now = 300;
  const dataset: Record<string, string> = {};
  const entries = [{ startTime: 10, duration: 100, transferSize: 2048 }];
  vi.stubGlobal("document", { documentElement: { dataset } });
  vi.stubGlobal("performance", { now: () => now, getEntriesByType: () => entries });
  expect(beginRoomPerformance(true)).toBe(0);
  recordRoomStage("architecture");
  now = 400;
  finishRoomPerformance("lunar");
  expect(JSON.parse(dataset.roomProfile)).toMatchObject({
    transferredBytes: 2048, readyMs: 400, resourceCount: 1, stages: { architecture: 300 }
  });
  now = 1000;
  expect(beginRoomPerformance()).toBe(1000);
  expect(dataset.roomProfile).toBeUndefined();
  entries.push({ startTime: 1010, duration: 10, transferSize: 512 });
  now = 1110;
  finishRoomPerformance("deco");
  expect(JSON.parse(dataset.roomProfile)).toMatchObject({
    transferredBytes: 512, readyMs: 110, resourceCount: 1, stages: {}
  });
});
