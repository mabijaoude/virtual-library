import type { ResolvedQuality } from "./types";

export type ResolutionStep = "initial" | "sharp" | "restored" | "economy";
export type FrameWindow = { seconds: number; count: number; slow: number; late: number; stalled: number };

export function frameWindow(): FrameWindow {
  return { seconds: 0, count: 0, slow: 0, late: 0, stalled: 0 };
}

// Ignore a single delayed texture, resize or GC. Demand two consecutive
// slow windows to step down. After a drop, don't keep testing the same
// expensive resolution as the visitor walks in and out of view of a window.
export function sampleResolution(window: FrameWindow, step: ResolutionStep, delta: number): ResolutionStep {
  if (step === "economy" || delta <= 0 || delta > .5) return step;
  window.count++;
  window.seconds += delta;
  if (delta > .022) window.late++;
  if (delta > .042) window.stalled++;
  if (window.seconds < 2.4) return step;
  const fps = window.count / window.seconds;
  const smooth = fps >= 55 && window.late <= window.count * .05;
  // A stable 30 Hz display can produce a smooth camera at its native cap.
  const struggling = fps < 28 || (fps < 42 && window.stalled > window.count * .08);
  window.slow = struggling ? window.slow + 1 : 0;
  window.count = window.late = window.stalled = window.seconds = 0;
  if (window.slow >= 2) {
    window.slow = 0;
    return step === "sharp" ? "restored" : "economy";
  }
  return smooth && step === "initial" ? "sharp" : step;
}

export function autoDensity(quality: ResolvedQuality, step: ResolutionStep, deviceRatio: number,
                            pixels: number, constrained: boolean) {
  const base = Math.max(1, Math.min(deviceRatio, quality === "lite" ? 1 : 1.25));
  if (step === "economy") return Math.max(.85, .8 * base);
  if (step !== "sharp" || constrained || pixels <= 0) return base;
  const cap = quality === "lite" ? 1_150_000 : 4_000_000;
  const target = Math.min(deviceRatio, 1.75, Math.sqrt(cap / pixels));
  return Math.max(base, Math.floor(target * 8) / 8);
}
