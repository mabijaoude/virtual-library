import { describe, expect, it } from "vitest";
import { autoDensity, frameWindow, sampleResolution, type ResolutionStep } from "./resolution";

describe("Auto pixel budget", () => {
  it("does not overdraw a native screen, limited device or large tablet", () => {
    expect(autoDensity("balanced", "sharp", 1, 2e6, false)).toBe(1);
    expect(autoDensity("lite", "sharp", 3, 390 * 844, true)).toBe(1);
    expect(autoDensity("lite", "sharp", 3, 390 * 844, false)).toBe(1.75);
    expect(autoDensity("lite", "sharp", 2, 1100 * 1100, false)).toBe(1);
    expect(autoDensity("balanced", "sharp", 2, 1920 * 1080, false)).toBe(1.375);
  });

  it("waits for sustained headroom and backs off without bouncing between resolutions", () => {
    const window = frameWindow();
    let step: ResolutionStep = "initial";
    const play = (fps: number, duration: number) => {
      for (let i = 0; i < fps * duration; i++) step = sampleResolution(window, step, 1 / fps);
      return step;
    };
    expect(play(60, 1)).toBe("initial");
    expect(play(60, 1.5)).toBe("sharp");
    expect(play(25, 2.5)).toBe("sharp");
    expect(play(25, 2.5)).toBe("restored");
    expect(play(120, 12)).toBe("restored");
    expect(play(18, 6)).toBe("economy");
    expect(play(120, 9)).toBe("economy");
  });

  it("ignores hidden time and preserves the quality of steady 30 Hz rendering", () => {
    const window = frameWindow();
    expect(sampleResolution(window, "initial", 12)).toBe("initial");
    expect(window.count).toBe(0);
    let step: ResolutionStep = "initial";
    for (let i = 0; i < 300; i++) step = sampleResolution(window, step, 1 / 30);
    expect(step).toBe("initial");
  });
});
