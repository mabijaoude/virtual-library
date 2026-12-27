import { useContext, useMemo } from "react";
import * as THREE from "three";
import { atmosphere } from "./atmosphere";
import { RoomClock, type SurfaceMotion } from "./roomTime";
import type { ResolvedQuality } from "./types";

// A small volume seated on the three elm billets. Integrate only as far as
// the back of the grate so a side view keeps its depth between the andirons.
const flames = `
  varying vec3 entry;
  uniform float seconds;
  ${atmosphere}

  float burn(vec3 p) {
    float h = p.y + .685;
    vec2 drift = vec2(p.x*8.1 + p.z*.82, h*3.83 - seconds*3.9);
    float curl = turbulence(drift*.7 + vec2(7.,-seconds*.68)) - .5;
    drift.x += curl * (.91 + 2.64*h) + .222*turbulence(drift*2.53);
    float gas = turbulence(drift)*.52 + turbulence(1.92*drift + 39.5)*.29 + turbulence(drift*3.63 + 7.35)*.19;
    float center = .093*curl + .036*sin(5.*p.x-.8*seconds);
    float edge = 1. - smoothstep(.041,.171,abs(p.z-center));
    float height = 1. - .52*pow(abs(p.x)*1.13,2.);
    float plume = ((gas-.5)*2.31 + .47*height) * height - .69*h;
    float light = smoothstep(.028,.234,plume) * smoothstep(.043,.231,h);
    return light * edge * (1.-smoothstep(.71,.90,abs(p.x))) * (1.-smoothstep(.86,1.28,h));
  }

  void main() {
    vec3 eye = cameraPosition - vec3(0.,1.48,-9.47);
    vec3 dir = normalize(entry - eye);
    vec3 halfBox = vec3(.91,.69,.174);
    vec3 exitDist = (halfBox - sign(dir)*entry) / max(abs(dir),vec3(.00001));
    float stepLen = min(min(exitDist.x,exitDist.y),exitDist.z) / float(STEPS);
    // Fixed screen-space jitter avoids repeated contours where the
    // sampling planes cross a curling flame at an oblique angle.
    float noise = fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005838))));
    vec3 p = entry + dir * ((.11+.78*noise)*stepLen);
    vec3 glow = vec3(0.);
    float coverage = 0.;
    for (int i=0; i<STEPS; ++i) {
      float heat = burn(p);
      vec3 tint = mix(vec3(1.62,.061,.003),vec3(3.85,.74,.019),heat*heat);
      tint += vec3(.13,.29,.058) * smoothstep(.93,.991,heat) * (1.-smoothstep(-.47,.19,p.y));
      float opacity = (1. - coverage) * min(.94,stepLen*6.35*heat);
      glow += opacity*tint;
      coverage += opacity;
      p += stepLen * dir;
    }
    // Flecks fade out well below the lintel.
    for (int i=0; i<7; ++i) {
      float k = float(i) * 12.345;
      float a = fract(seconds*(.49 + .12*sin(k)) + k);
      float z = .083*cos(k);
      float d = (z-entry.z)/min(dir.z,-.0001);
      vec2 spark = entry.xy + dir.xy*d - vec2(.63*sin(k)+.056*sin(k+7.*a), -.49+.98*a);
      if (d > 0. && d < stepLen*float(STEPS)) {
        float flash = (1.-smoothstep(.001,.011,length(spark*vec2(1.,.52)))) * sin(3.14159*a);
        glow += vec3(5.,1.7,.11) * flash;
        coverage = max(coverage,flash);
      }
    }
    if (coverage < .002) discard;
    gl_FragColor = vec4(glow/coverage,coverage);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function Hearth({ quality }: { quality: ResolvedQuality }) {
  const seconds = useContext(RoomClock);
  const uniforms = useMemo(() => ({ seconds }), [seconds]);
  return (
    <mesh position={[0, 1.48, -9.47]} raycast={() => null} renderOrder={2}>
      <boxGeometry args={[1.82, 1.38, .348]} />
      <shaderMaterial
        transparent depthWrite={false} uniforms={uniforms} toneMapped={false}
        defines={{ STEPS: quality === "lite" ? 9 : quality === "cinematic" ? 16 : 12 }}
        vertexShader={`varying vec3 entry;
          void main() {
            entry = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
          }`}
        fragmentShader={flames}
      />
    </mesh>
  );
}

const firelight: Record<string, string> = {
  "Oxblood Wool": `
    vec2 chair = vec2(abs(q.x)-1.8,q.z-2.45);
    vec2 desk = vec2(q.x*.67,q.z-1.2);
    vec2 leg = abs(vec2(abs(q.x)-1.,abs(q.z-1.2)-.43));
    float occlusion = .51*exp(-1.68*dot(desk,desk)) + .33*exp(-22.*dot(leg,leg))
                    + .61*exp(-1.87*dot(chair,chair));
    diffuseColor.rgb *= (.798+.24*turbulence(q.xz*84.))*(1.-occlusion);`,
  "Ember bed": `
    float coal = turbulence(q.xy*11. + q.z*4. + vec2(.18,.12)*seconds);
    totalEmissiveRadiance *= .064 + smoothstep(.19,.92,coal) * (1.26 + .22*sin(6.*seconds+8.*q.x));
    diffuseColor.rgb *= .2;`,
  "Smoke fired brick": `
    float hearth = max(0.,1. - length((q.xy-vec2(.0,.92))*vec2(.81,.85)));
    diffuseColor.rgb *= (.39 + .48 * turbulence(q.xy*22.)) * (1.-.49*smoothstep(1.,2.,q.y));
    totalEmissiveRadiance += vec3(.57,.078,.012)*hearth*hearth*(.64+.24*sin(6.*seconds+8.*q.x));`,
  "Charred elm": `
    float grain = turbulence(q.xy*vec2(8.,184.)+q.z*61.);
    diffuseColor.rgb *= .22 + grain*grain;
    totalEmissiveRadiance += vec3(.43,.025,.001)*smoothstep(.58,.95,grain)*(.67+.26*sin(4.*seconds+9.*q.x));`,
  "Bottle green hide": `
    float pebble = turbulence(vec2(q.x + .27*q.y, q.z + .87*q.y)*181.);
    diffuseColor.rgb *= 1.04 + .28*pebble;
    roughnessFactor = .41 + .21*pebble;`,
  "Carved chimneypiece": `
    vec2 stone = vec2(q.x+.6*q.z,q.y-.56*q.x);
    float band = turbulence(3.7*stone) + .27*turbulence(14.*stone);
    diffuseColor.rgb *= .94 + .082*band - .103*(1.-smoothstep(.002,.029,abs(band-.61)));`
};

export const heritageSurfaces: SurfaceMotion = (material, time) => {
  const program = firelight[material.name];
  if (!program) return;
  material.customProgramCacheKey = () => "hearth-" + material.name;
  material.onBeforeCompile = shader => {
    const varying = "varying vec3 hearthPoint;\n";
    shader.uniforms.seconds = time;
    shader.vertexShader = varying + shader.vertexShader.replace("#include <begin_vertex>", `
      #include <begin_vertex>
      hearthPoint = (modelMatrix*vec4(position,1.)).xyz;`);
    shader.fragmentShader = varying + "uniform float seconds;\n" + atmosphere +
      shader.fragmentShader.replace("#include <emissivemap_fragment>", `
        #include <emissivemap_fragment>
        vec3 q = hearthPoint;
        ${program}`);
  };
};
