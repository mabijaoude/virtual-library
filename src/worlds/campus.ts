import * as THREE from "three";
import { finishMaterial } from "./surfaceFinish";
import { pivotMovement, type SurfaceMotion } from "./roomTime";

// The pool camera draws just the exterior. No shelves, interface, or second
// transmission pass through the room's main glass wall.
export const CAMPUS_LAYER = 4;
export const bearing = new THREE.Vector3(-4.73, 0, -15.2);

export function rotorAngle(t: number) {
  return .23 * t + .39 * Math.sin(.41 * t) + .063 * Math.sin(.93 * t);
}

// Glass softens the overhead sun. Temper the plant at its centre and add
// fine parallel veins to the broad blades. Keep the orange bracts luminous.
const planter = `
  vec2 around = vec2(abs(pt.x) - 6.2, pt.z - sign(pt.x)*5.7);
  float spread = length(around);
  float nest = smoothstep(.062,.392,spread);
  if (pt.y < .814) {
    float pebble = grain(pt.xz * 126.) + .35 * grain(pt.xz * 42.);
    diffuseColor.rgb *= (.66 + .44*nest) * (1.+.62*pebble)
                     * (1. - .68*smoothstep(.333,.473,spread));
  } else {
    float w = pt.y + .45*spread + .13*pt.x + .025*sin(14.*pt.z + 4.*pt.y);
    float rib = smoothstep(.62,.998,cos(w * 516.)) * (1.-smoothstep(.003,.012,fwidth(w)));
    float green = smoothstep(.012,.052,diffuseColor.g-diffuseColor.r);
    float vein = .06*grain(plane * 91.) + .23*rib;
    diffuseColor.rgb *= mix(1.31,(.63+.55*nest)*(1.+vein),green);
    diffuseColor.rgb += vec3(.003,.019,.006)*green;
  }
`;

const stoneware = `
  float r = length(vec2(abs(pt.x) - 6.2, pt.z - sign(pt.x)*5.7));
  float grooves = sin(36.*atan(pt.z-sign(pt.x)*5.7,pt.x-sign(pt.x)*6.2));
  float mask = smoothstep(.163,.214,pt.y)*(1.-smoothstep(.698,.742,pt.y));
  float glaze = .067*grain(plane*12.) + .21*grain(plane*239.);
  float contact = smoothstep(.015,.13,pt.y)*smoothstep(.429,.5,r);
  diffuseColor.rgb *= (.63+.35*contact)*(1.+glaze+.059*grooves*mask);
`;

const leafLight = `
  float h = smoothstep(1.7, 5.73, pt.y);
  float glint = grain(plane*3.1) + .42*grain(plane*15.);
  float low = smoothstep(.951,1.29,pt.y);
  float sun = clamp(.76*h + .51*glint + .31,0.,1.);
  diffuseColor.rgb *= mix(vec3(.42,.53,.52), vec3(1.57,1.39,1.16),sun) * (.6+.43*low);
`;

const woodLight = `
  vec2 pos = vec2(abs(pt.x) - 8.8, min(abs(pt.z+15.2),abs(pt.z+22.1)));
  if (pt.y < .985) {
    float earth = grain(pt.xz * 87.) + .6 * grain(pt.xz * 27.);
    float bed = length(pos/vec2(1.92,1.19));
    float leaves = 1.-smoothstep(.12,.4,abs(bed-.83)+.19*grain(pt.xz*7.));
    float core = 1.-smoothstep(.14,.69,length(pos));
    diffuseColor.rgb *= (.92 - .41*leaves - .62*core) * (1.+.84*earth);
  } else {
    vec2 rings = vec2(pt.x+.74*pt.z + .02*sin(5.*pt.y),pt.y*.138);
    float bark = grain(rings*39.) + .42*grain(rings*162.);
    float shade = .97 - .41*smoothstep(2.,5.06,pt.y);
    diffuseColor.rgb *= (1. + .64*bark) * shade;
  }
`;

const paleOak = `
  vec2 along = vec2(pt.x + .31*pt.y, pt.z*.19+pt.y*.41);
  float curl = grain(along*4.9);
  float line = grain(along*vec2(145.,12.) + vec2(3.*curl,0.));
  diffuseColor.rgb *= .973 + .19*line + .098*curl;
`;

const walkway = `
  float foot = length(pt.xz - vec2(-4.73,-15.2));
  float leaf = .77*grain(pt.xz*1.8) + .44*grain(pt.xz*6.2);
  float sun = smoothstep(3.7,6.1,abs(pt.x)-leaf*.81);
  float shadow = .33 * sun + .19 * leaf + .31*(1. - smoothstep(.85,1.6,foot));
  diffuseColor.rgb *= (1. - shadow) * (1.+.14*grain(pt.xz*14.));
`;

export const campusSurfaces: SurfaceMotion = (material, time, object) => {
  if (material.name === "Planting") {
    material.color.multiplyScalar(.52);
    material.envMapIntensity = .14;
    finishMaterial(material, "petioles", `
      diffuseColor.rgb *= (.36 + .71*smoothstep(.78,1.24,pt.y))
                         * (1.+.33*grain(vec2(plane.x*169.,pt.y*4.)));
    `);
  }
  if (material.name === "Split leaves") finishMaterial(material, "paddle", planter);
  if (material.name === "Salt glazed stoneware") finishMaterial(material, "stoneware", stoneware);
  if (material.name === "Acoustic fins" || material.name === "White ash") finishMaterial(material, "oak", paleOak);
  if (material.name === "Mineral lining") {
    finishMaterial(material, "court", `if (pt.z < -10. && pt.y < .36) { ${walkway} }`);
  }
  const bushes = material.name === "Lily borders";
  const canopy = ["Campus branching", "Courtyard crowns", "Outer shoots"].includes(material.name);
  if (canopy || bushes || ["Sculpture court", "Rotor bearings", "Cobalt folios"].includes(material.name)) {
    object.layers.enable(CAMPUS_LAYER);
  }
  if (material.name === "Cobalt folios") {
    const turn = pivotMovement(object, new THREE.Vector3(0,1,0), bearing);
    return seconds => turn(rotorAngle(seconds));
  }
  if (!bushes && !canopy) return;
  material.customProgramCacheKey = () => bushes ? "lily-border" : "campus-tree";
  material.onBeforeCompile = shader => {
    shader.uniforms.roomTime = time;
    shader.vertexShader = "uniform float roomTime;\n" + shader.vertexShader.replace("#include <project_vertex>", `
      vec3 p = (modelMatrix * vec4(transformed, 1.)).xyz;
      float phase = 1.72 * roomTime - .66 * p.x + .37 * p.z;
      float gust = sin(phase) + .38 * sin(.68 * phase + p.y * 2.);
      float rustle = sin(roomTime * 4.75 + p.z * 4.17 + p.x * 2.93 - p.y);
      float h = ${bushes ? "smoothstep(.963, 1.55, p.y)" : "smoothstep(1.5, 6.3, p.y)"};
      vec3 movement = vec3(.153 * gust, .043 * rustle, .046 * rustle + .041 * gust);
      transformed += inverse(mat3(modelMatrix)) * (movement * h * ${bushes ? ".47" : "1."});
      #include <project_vertex>
    `);
  };
  if (material.name === "Campus branching") finishMaterial(material, "campus-bark", woodLight);
  else finishMaterial(material, "campus-leaves", leafLight);
};
