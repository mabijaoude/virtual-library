import type * as THREE from "three";

// Keep the grain in metres, including when a meshopt transform moves the
// coordinate origin into a parent. Sample the rest pose so bent leaves and
// passing machinery carry their surface with them. No per-frame allocations.
export type Finish = THREE.MeshStandardMaterial["onBeforeCompile"];

const textureNoise = `
  float grainHash(vec2 p) {
    vec3 h = fract(vec3(p.xyx) * vec3(.1031,.1030,.0973));
    h += dot(h, h.yzx + 33.33);
    return fract((h.x + h.y) * h.z);
  }
  float rawGrain(vec2 p) {
    vec2 cell = floor(p);
    vec2 q = fract(p);
    q = q * q * (3. - 2. * q);
    float value = mix(mix(grainHash(cell),grainHash(cell+vec2(1.,0.)),q.x),
                      mix(grainHash(cell+vec2(0.,1.)),grainHash(cell+1.),q.x),q.y);
    return value - .5;
  }
  float grain(vec2 p) {
    // Fade subpixel patterns at grazing angles and on lower resolutions.
    vec2 width = fwidth(p);
    return rawGrain(p) * (1. - smoothstep(.45, 1.75, max(width.x,width.y)));
  }
`;

// Append to existing moving surfaces rather than replacing the wind or clock
// program. The caller provides a distinct program key for each fragment.
export function surface(color: string, preceding?: Finish, space: "world" | "mesh" = "world"): Finish {
  return function (this: THREE.MeshStandardMaterial, shader, renderer) {
    preceding?.call(this, shader, renderer);
    shader.vertexShader = "varying vec3 finishPoint;\n" + shader.vertexShader.replace("#include <project_vertex>", `
      vec4 samplePoint = vec4(position, 1.);
      #ifdef USE_INSTANCING
        samplePoint = instanceMatrix * samplePoint;
      #endif
      finishPoint = ${space === "mesh" ? "samplePoint.xyz" : "(modelMatrix * samplePoint).xyz"};
      #include <project_vertex>
    `);
    shader.fragmentShader = "varying vec3 finishPoint;\n" + textureNoise
      + shader.fragmentShader.replace("#include <color_fragment>", `
        #include <color_fragment>
        float surfaceRelief = 0.;
        {
          vec3 pt = finishPoint;
          vec2 plane = vec2(pt.x + .73 * pt.z, pt.y + .29 * pt.z - .12 * pt.x);
          ${color}
        }
      `);
    // Use actual view-space derivatives for a shallow embossed finish. A
    // height of .001 is one millimetre even under non-uniform scale.
    if (color.includes("surfaceRelief")) {
      shader.fragmentShader = shader.fragmentShader.replace("#include <normal_fragment_maps>", `
        #include <normal_fragment_maps>
        {
          vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition);
          vec3 across = cross(dy,normal), along = cross(normal,dx);
          float det = dot(dx,across);
          vec3 slope = dFdx(surfaceRelief)*across + dFdy(surfaceRelief)*along;
          normal = normalize(normal - slope * sign(det)/max(1.e-8,abs(det)));
        }
      `);
    }
  };
}

export function finishMaterial(material: THREE.MeshStandardMaterial, key: string, color: string) {
  const previous = material.customProgramCacheKey();
  material.onBeforeCompile = surface(color, material.onBeforeCompile);
  material.customProgramCacheKey = () => previous + "-" + key;
}
