import type { QualityPreference, ResolvedQuality, WorldDefinition } from "./types";

export type WorldModelLoadPlan = {
  initialUrl: string;
  upgradeUrl?: string;
};

// Starts only after the first fully rendered frame has been presented.
export const WORLD_MODEL_UPGRADE_DELAY_MS = 900;

// The bootstrap chose the Auto image tier before the first fetch.
export function resolveQuality(preference: QualityPreference): ResolvedQuality {
  if (preference !== "auto") return preference;
  return document.documentElement.dataset.autoQuality === "balanced" ? "balanced" : "lite";
}

export function roomImage(url: string, quality: ResolvedQuality): string {
  return quality === "lite" ? url.replace(/\.webp(?=\?|$)/, "-lite.webp") : url;
}

export function resolveWorldModelLoadPlan(
  world: WorldDefinition,
  quality: ResolvedQuality,
  saveData: boolean
): WorldModelLoadPlan {
  return {
    initialUrl: world.assets.fallbackModel,
    upgradeUrl: quality === "cinematic" && !saveData ? world.assets.completeModel : undefined
  };
}
