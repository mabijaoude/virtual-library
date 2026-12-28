import { describe, expect, it, vi } from "vitest";
import {
  resolveQuality, resolveWorldModelLoadPlan,
  WORLD_MODEL_UPGRADE_DELAY_MS
} from "./loading";
import { WORLDS } from "./registry";

describe("world model loading", () => {
  it("keeps Auto on the same image tier as the bootstrap and respects explicit quality", () => {
    const dataset = { autoQuality: "lite" };
    vi.stubGlobal("document", { documentElement: { dataset } });
    try {
      expect(resolveQuality("auto")).toBe("lite");
      expect(resolveQuality("cinematic")).toBe("cinematic");
      dataset.autoQuality = "balanced";
      expect(resolveQuality("auto")).toBe("balanced");
      expect(resolveQuality("lite")).toBe("lite");
    } finally { vi.unstubAllGlobals(); }
  });

  it("opens every room with its compact authored model", () => {
    for (const world of WORLDS) {
      const plan = resolveWorldModelLoadPlan(world, "balanced", false);
      expect(plan.initialUrl).toBe(world.assets.fallbackModel);
      expect(plan.upgradeUrl).toBeUndefined();
    }
  });

  it("reserves the complete model for explicit cinematic sessions", () => {
    for (const world of WORLDS) {
      expect(resolveWorldModelLoadPlan(world, "lite", false).upgradeUrl).toBeUndefined();
      expect(resolveWorldModelLoadPlan(world, "balanced", false).upgradeUrl).toBeUndefined();
      expect(resolveWorldModelLoadPlan(world, "cinematic", true).upgradeUrl).toBeUndefined();
      expect(resolveWorldModelLoadPlan(world, "cinematic", false).upgradeUrl).toBe(world.assets.completeModel);
    }
  });

  it("gives input priority after reveal and starts details during the first visit", () => {
    expect(WORLD_MODEL_UPGRADE_DELAY_MS).toBeGreaterThan(0);
    expect(WORLD_MODEL_UPGRADE_DELAY_MS).toBeLessThanOrEqual(1500);
  });
});
