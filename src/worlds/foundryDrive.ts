// The machined frame in rooms/foundry.py carries a pair of 16-tooth
// pinions, one on each side of the main 60-tooth register.
export const WHEEL = 60;
export const PINION = 16;
export const MODULE = 2 * 1.34 / WHEEL;
export const SPACING = (WHEEL + PINION) * MODULE / 2;
export const pinionPhase = (angle: number) => Math.PI / PINION - angle * WHEEL / PINION;

export function toothOutline(count: number) {
  const pitch = count * MODULE / 2;
  const pressure = 20 * Math.PI / 180;
  const base = pitch * Math.cos(pressure);
  const root = pitch - 1.24 * MODULE;
  const tip = pitch + MODULE;
  const flank = (radius: number) => {
    const a = Math.acos(Math.min(1, base / radius));
    return Math.PI / (2 * count) + Math.tan(pressure) - pressure - Math.tan(a) + a - 0.0013 / pitch;
  };
  const inner = Math.max(root, base);
  const profile = [[root, flank(inner)]];
  if (inner > root) profile.push([inner, flank(inner)]);
  for (let i = 1; i <= 4; i++) {
    const r = inner + (tip - inner) * i / 4;
    profile.push([r, flank(r)]);
  }
  const tooth = [...profile.map(([r, a]) => [r, -a]), ...profile.reverse()];
  return Array.from({ length: count }, (_, j) => tooth.map(([r, a]) => {
    const angle = j * 2 * Math.PI / count + a;
    return [r * Math.cos(angle), r * Math.sin(angle)] as const;
  })).flat();
}
