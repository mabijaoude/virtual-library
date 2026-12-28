export const ARKSHIP_NAVIGATION_DESIGN = {
  viewSeconds: 18,
  transitionSeconds: 0.85,
  views: ["journey", "habitat", "community"],
  route: "07-A",
  origin: "Sol",
  destination: "Epsilon Eridani",
  station: "Cygnus Archive",
  arrivalWindow: "18 days · 6 hours"
} as const;

export type ArkshipNavigationView = typeof ARKSHIP_NAVIGATION_DESIGN.views[number];
