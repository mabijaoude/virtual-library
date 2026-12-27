import * as THREE from "three";
import { pivotMovement, type SurfaceMotion } from "./roomTime";

// The pool camera draws just the exterior. No shelves, interface, or second
// transmission pass through the room's main glass wall.
export const CAMPUS_LAYER = 4;
export const bearing = new THREE.Vector3(-4.73, 0, -15.2);

export function rotorAngle(t: number) {
  return .23 * t + .39 * Math.sin(.41 * t) + .063 * Math.sin(.93 * t);
}

export const campusSurfaces: SurfaceMotion = (material, time, object) => {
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
};
