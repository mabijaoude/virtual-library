import type * as THREE from "three";
import type { RoomTime, SurfaceMotion } from "./roomTime";

const weather = `
  uniform float gardenTime;
  // A front crosses the terrace, reaching the sill after the trees.
  float gust(vec3 p) {
    float u = gardenTime * 1.31 - p.x * .46 - p.z * .29;
    return .64 * sin(u) + .32 * sin(1.82 * u + p.z * .91) + .11 * sin(3.3 * u + p.x);
  }
`;

export function cypressWind(time: RoomTime): THREE.MeshBasicMaterial["onBeforeCompile"] {
  return shader => {
    shader.uniforms.gardenTime = time;
    shader.vertexShader = weather + shader.vertexShader.replace("#include <begin_vertex>", `
      #include <begin_vertex>
      vec3 root = instanceMatrix[3].xyz;
      float h = position.y;
      float sway = gust(root + vec3(0.,0.,1.8 * h));
      float sprig = sin(gardenTime * 3.1 + 14. * h - root.x + 2. * position.z);
      transformed.x += .225 * h * h * sway + .031 * sprig * h;
      transformed.z += .079 * sway * h + .025 * sprig * h;
      vColor.rgb *= 1. + .085 * sprig;
    `);
  };
}

// Work in metres after GLB node reconstruction. Use the same bend for the
// flower heads and stems in both tiers. Weight reaches zero at each pot.
const flowering = `
  float vine = step(17., -p.z);
  float sill = step(p.z, -10.) * step(-12., p.z);
  float root = mix(mix(.605, 1.64, sill), .51, vine);
  float t = max(0., p.y - root);
  float w = gust(p);
  float flicker = sin(4.7 * gardenTime - p.x * 3.4 + p.z * 4.57 + p.y);
  float bend = mix(t*t*.092, .028 * t, vine);
  vec3 offset = vec3(bend * (w + .23 * flicker), -.013 * w*w*t, .024 * t * flicker);
`;

const flutter = `
  float side = sign(p.x);
  bool nearSill = p.z > -13.;
  vec3 origin = nearSill ? vec3(side * 4.24, 2.16, -11.63) : vec3(side * 3.89, 1.68, -14.54);
  vec3 local = p - origin;
  float t = gardenTime + 3.8 * side + (nearSill ? 0. : 11.);
  float visit = smoothstep(-.76,.71,sin(t * .63));
  float beat = .29 + (.37 + .47 * visit) * sin(t * (nearSill ? 49. : 46.));
  // Close the wings together about the body, then bank the whole insect.
  vec3 folded = vec3(local.x * cos(beat), local.y, local.z + abs(local.x) * sin(beat));
  float bank = .49 * sin(4.5 * t) - .52;
  folded.xy = mat2(cos(bank),sin(bank),-sin(bank),cos(bank)) * folded.xy;
  float yaw = .93 * sin(t * 2.1);
  folded.xz = mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw)) * folded.xz;
  float span = nearSill ? .551 : 1.4;
  vec3 offset = folded - local + vec3(
    span * visit * sin(1.59 * t) - side * .271 * visit,
    .18 * visit + .098 * sin(t * 4.6) + .046 * sin(9.7 * t),
    (nearSill ? .21 : .43) * cos(t * 1.88)
  );
`;

export const gardenSurfaces: SurfaceMotion = (material, time) => {
  const butterfly = material.name === "Garden whites";
  if (!butterfly && !["Terrace lavender", "Lavender florets", "Grapevine canopy", "Damask roses", "Late summer fruit"].includes(material.name)) return;
  material.customProgramCacheKey = () => butterfly ? "garden-whites" : "garden-breeze";
  material.onBeforeCompile = shader => {
    shader.uniforms.gardenTime = time;
    shader.vertexShader = weather + shader.vertexShader.replace("#include <project_vertex>", `
      vec3 p = (modelMatrix * vec4(transformed,1.)).xyz;
      ${butterfly ? flutter : flowering}
      transformed += inverse(mat3(modelMatrix)) * offset;
      #include <project_vertex>
    `);
  };
};

// The terrace lies past the interior shadow camera. Project the arbors,
// tall cypresses and urns onto the paving without a second shadow map.
export function gardenShade(time: RoomTime): THREE.MeshStandardMaterial["onBeforeCompile"] {
  return shader => {
    shader.uniforms.gardenTime = time;
    shader.vertexShader = "varying vec2 paving;\n" + shader.vertexShader.replace("#include <project_vertex>", `
      paving = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xz;
      #include <project_vertex>
    `);
    shader.fragmentShader = weather + "varying vec2 paving;\n" + shader.fragmentShader.replace("#include <color_fragment>", `
      #include <color_fragment>
      vec2 p = paving;
      float gusts = gust(vec3(p.x, 0., p.y));
      vec2 pergola = p - vec2(1.24,-.53);
      vec2 border = abs(vec2(abs(pergola.x), pergola.y) - vec2(6.5,-20.08)) - vec2(3.53,1.34);
      float slats = smoothstep(.25,.47,abs(fract(pergola.x / .435) - .5));
      float leaf = sin(p.x * 11. + p.y * 4.2 + .42 * gusts) + sin(p.y * 13. + sin(p.x * 7.2));
      float arbor = (.59 + .37 * slats + .12 * leaf) * (1. - smoothstep(-.22,.14,max(border.x,border.y) - .075 * leaf));
      vec2 rose = vec2(abs(p.x),p.y) - vec2(4.1,-15.);
      float shade = max(arbor, 1. - smoothstep(.14,.57,length(rose)));
      shade = max(shade, (.69 + .1 * leaf) * (1. - smoothstep(.25,.66,length(vec2(abs(p.x - .54),p.y) - vec2(4.1,-15.2)))));
      for (int i=0;i<2;i++) {
        vec2 tree = p - (i == 0 ? vec2(-5.8,-16.6) : vec2(6.1,-17.8));
        vec2 shadow = vec2(2.47 + gusts * .13,-.98);
        float h = clamp(dot(tree,shadow) / dot(shadow,shadow), 0., 1.);
        float radius = .15 + .55 * sin(3.14 * pow(h,.76)) + .026 * leaf;
        shade = max(shade, 1. - smoothstep(radius - .14, radius + .12,length(tree - h * shadow)));
      }
      diffuseColor.rgb *= mix(vec3(1.23,1.18,1.05),vec3(.42,.49,.58),clamp(shade,0.,1.));
    `);
  };
}
