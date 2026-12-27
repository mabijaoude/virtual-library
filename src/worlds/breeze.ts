import type { MeshStandardMaterial } from "three";
import type { RoomTime } from "./roomTime";

// Meshopt quantizes the model in its local frame. Bend the crown in metres,
// relative to the trunk tops, so detail upgrades preserve the wind phase.
export function palmBreeze(material: MeshStandardMaterial, time: RoomTime) {
  material.customProgramCacheKey = () => "quayside-fronds";
  material.onBeforeCompile = (shader) => {
    shader.uniforms.roomTime = time;
    shader.vertexShader = "uniform float roomTime;\n" + shader.vertexShader.replace(
      "#include <project_vertex>", `
        vec3 p = (modelMatrix * vec4(transformed, 1.0)).xyz;
        float radius = min(min(distance(p, vec3(-9.47, 5.802, -15.67)), distance(p, vec3(-13.03, 4.312, -18.07))),
                           min(distance(p, vec3(10.44, 5.352, -18.07)), distance(p, vec3(13.78, 6.482, -19.37))));
        float flex = smoothstep(0.14, 2.9, radius);
        float gust = sin(roomTime * 1.83 - 0.73 * p.x + 0.4 * p.z)
                   + 0.54 * sin(roomTime * 2.9 - 1.2 * p.x - p.y);
        float flick = sin(4.6 * roomTime + 3.5 * p.z - 2.7 * p.x);
        vec3 offset = vec3(0.115 * gust, 0.088 * gust + 0.035 * flick, 0.049 * flick);
        transformed += inverse(mat3(modelMatrix)) * (offset * flex);
        #include <project_vertex>
      `
    );
  };
}

// Warm salt staining above the high-water line. The soft patches of light
// travel up the vertical faces only, leaving the walking surface matte.
export function quayLight(material: MeshStandardMaterial, time: RoomTime) {
  material.customProgramCacheKey = () => "sunlit-quay";
  material.onBeforeCompile = (shader) => {
    shader.uniforms.roomTime = time;
    const position = "varying vec3 quay;\n";
    shader.vertexShader = position + shader.vertexShader.replace("#include <project_vertex>", `
      quay = (modelMatrix * vec4(transformed, 1.)).xyz;
      #include <project_vertex>
    `);
    shader.fragmentShader = "uniform float roomTime;\n" + position + shader.fragmentShader.replace(
      "#include <color_fragment>", `
        #include <color_fragment>
        vec2 stone = quay.xz + vec2(.42,1.) * quay.y;
        float wash = sin(4.1 * stone.x + 2.6 * sin(3.93 * stone.y - .85 * roomTime) + 1.42 * roomTime);
        float fleck = sin(11.3 * stone.y - .81 * roomTime + 3.7 * wash);
        float grain = fract(52.982 * fract(dot(floor(stone * 91.), vec2(.06711,.005837))));
        float height = smoothstep(-1.16,-.14,quay.y + wash * .08);
        diffuseColor.rgb *= (.75 + .25 * height) * (.91 + .122 * grain + .044 * sin(7.9 * stone.y));
        // Ambient contact at the palm planters and timber cradles.
        vec2 p = vec2(abs(quay.x),quay.z);
        float tree = min(min(distance(quay.xz, vec2(-10.3,-15.9)),distance(quay.xz, vec2(-12.6,-18.3))),
                         min(distance(quay.xz, vec2(11.1,-18.3)),distance(quay.xz, vec2(13.6,-19.6))));
        vec2 base = p - (quay.x < 0. ? vec2(8.4,-20.8) : vec2(8.95,-22.8));
        vec2 rack = abs(base - vec2(1.1,1.65)) - vec2(.25,1.);
        vec2 rear = abs(base - vec2(3.76,6.45)) - vec2(.25,.75);
        float gap = min(tree - .89, min(max(rack.x,rack.y),max(rear.x,rear.y)));
        diffuseColor.rgb *= .52 + .48 * smoothstep(-.04,.51,gap);
        diffuseColor.rgb += vec3(.062,.086,.082) * pow(.5 + .5 * fleck, 5.) * (1.-height);
      `
    );
  };
}
