// Project the loaded pier bases and freestanding candles onto the walk plane.
// Share the same dimensions with contact shading and guided shelf views.
export const GOTHIC_CANDLE_STAND_POSITIONS = [-7.2, 0, 7.2] as const;
export const GOTHIC_FIXTURES = [-1, 1].flatMap(side => [
  ...[-8.28, -4.14, 0, 4.14, 8.28].map(z => ({ x: side * 4.0, z, radius: 0.55, height: 7.2 })),
  ...GOTHIC_CANDLE_STAND_POSITIONS.map(z => ({ x: side * 3.14, z, radius: 0.2, height: 1.75 }))
]);

export const GOTHIC_OBSTACLES = GOTHIC_FIXTURES.map(({ x, z, radius }) => ({
  minX: x - radius, maxX: x + radius, minZ: z - radius, maxZ: z + radius
}));
