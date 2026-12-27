// Smooth, deterministic value noise. All velocities use room seconds, so
// changing quality never restarts the weather or requires a video texture.
export const atmosphere = `
  float airSample(vec2 cell) {
    vec3 q = fract(cell.xyx * vec3(.1313, .1077, .1531));
    q += dot(q, q.yzx + 31.32);
    return fract((q.x + q.y) * q.z);
  }
  float turbulence(vec2 uv) {
    vec2 cell = floor(uv);
    vec2 f = fract(uv);
    f = f * f * (3. - 2. * f);
    return mix(mix(airSample(cell), airSample(cell + vec2(1., 0.)), f.x),
               mix(airSample(cell + vec2(0., 1.)), airSample(cell + 1.), f.x), f.y);
  }
  float billows(vec2 uv) {
    mat2 warp = mat2(1.58, -1.36, 1.36, 1.58);
    float a = .54 * turbulence(uv);
    uv = warp * uv + 11.7;
    a += .27 * turbulence(uv);
    uv = warp * uv + 31.1;
    return a + .13 * turbulence(uv) + .06 * turbulence(warp * uv);
  }
`;
