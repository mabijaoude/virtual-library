// Distances in metres, measured at the ends of the turned bronze lips.
export const SPILLWAYS = 8;
export const FLOWS = [
  { radius: 0.82, height: 1.412, landing: 1.43, level: 0.601, speedY: 0.55, pool: 1.84, width: 0.023 },
  { radius: 0.031, height: 1.733, landing: 0.413, level: 1.435, speedY: 3.52, pool: 0.595, width: 0.014 }
].map(flow => ({
  ...flow,
  flight: (flow.speedY + Math.sqrt(flow.speedY ** 2 + 19.62 * (flow.height - flow.level))) / 9.81
}));

export function streamPoint(flow: typeof FLOWS[number], phase: number) {
  const t = phase * flow.flight;
  return [flow.radius + (flow.landing - flow.radius) * phase,
    flow.height + flow.speedY * t - 4.905 * t * t] as const;
}
