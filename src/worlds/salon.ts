import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { atmosphere } from "./atmosphere";
import { pivotMovement, type SurfaceMotion } from "./roomTime";

const center = new THREE.Vector3(0,2.294,0);
const period = { hour: 43200, minute: 3600, second: 60 } as const;

export function dialSeconds(now: Date) {
  return (now.getHours()%12)*3600 + now.getMinutes()*60 + now.getSeconds() + now.getMilliseconds()*.001;
}

export function clockHand(mesh: THREE.Mesh) {
  const match = /^Salon[ _](hour|minute|second)[ _]([0-3])$/.exec(mesh.name);
  if (!match) return;
  const duration = period[match[1] as keyof typeof period];
  const angle = Number(match[2]) * Math.PI/2;
  const out = new THREE.Vector3(Math.sin(angle),0,Math.cos(angle));
  const turn = pivotMovement(mesh,out,center);
  return (seconds: number) => turn(-2*Math.PI * (seconds%duration)/duration);
}

// Broad highlights for the real coves, chandelier, drum and reading lamps.
// Intersect the sight ray reflected in the marble with each fixture height.
// This stays soft at glancing angles without a second pass over the library.
const highlights = `
  vec2 p = salonPoint.xz;
  vec2 v = (p-cameraPosition.xz)/max(.1,cameraPosition.y-salonPoint.y);
  float slope = length(v);
  vec2 ceiling = abs(p+6.62*v);
  float cove = max(max(ceiling.x,ceiling.y),dot(ceiling,vec2(.7071)));
  float light = .16*(1.-smoothstep(.18,1.17,abs(cove-9.02)));
  light += .34*(1.-smoothstep(.36,2.2,length(p+6.26*v)));
  vec2 table = p + 1.31*v;
  light += .35*(1.-smoothstep(.06,.61,length(vec2(abs(table.x)-3.97,table.y+1.74))));
  vec2 dir = v/max(.01,slope);
  float axial = -dot(p,dir);
  float side = length(p+dir*axial);
  float h = (axial-.72)/max(.01,slope);
  float column = smoothstep(.0,.45,h) * (1.-smoothstep(3.6,4.63,h)) * (1.-smoothstep(.48,1.1,side));
  light *= 1.-column;
  light += column*.41*(1.-smoothstep(.19,.63,abs(h-2.294)));
  float flutes = cos(14.*side)*.5 + .5;
  outgoingLight = mix(outgoingLight,vec3(.018,.117,.093)+vec3(.164,.086,.007)*flutes,column*.24);
  outgoingLight += vec3(.82,.54,.26)*light*(.47+.42*min(1.,slope));
`;

// The lamp foot, saucer and their soft shadows share the same coordinates
// on both marble tables. Keep the contact detail on the low-power renderer.
export const tableContact: THREE.MeshPhysicalMaterial["onBeforeCompile"] = shader => {
  const varying = "varying vec3 tablePoint;\n";
  shader.vertexShader = varying + shader.vertexShader.replace("#include <begin_vertex>", `
    #include <begin_vertex>
    tablePoint = (modelMatrix * vec4(position,1.)).xyz;
  `);
  shader.fragmentShader = varying + shader.fragmentShader.replace("#include <opaque_fragment>", `
    vec2 p = vec2(abs(tablePoint.x), tablePoint.z);
    float foot = distance(p,vec2(3.97,-1.74));
    float saucer = distance(p,vec2(3.648,-1.507));
    float cupShade = distance(p,vec2(3.574,-1.454));
    float occlusion = (.26+.74*smoothstep(.167,.235,foot))
                    * (.28+.72*smoothstep(.094,.158,saucer))
                    * (.67+.33*smoothstep(.038,.14,cupShade));
    outgoingLight *= mix(1.,occlusion,smoothstep(.82,.83,tablePoint.y));
    #include <opaque_fragment>
  `);
};

const finishes: Record<string,string> = {
  "Reeded lacquer": `
    vec2 coffee = vec2(abs(salonPoint.x)-3.648,salonPoint.z+1.507);
    if (length(coffee)<.068 && salonPoint.y>.941 && salonPoint.y<.952) {
      float crema = smoothstep(.041,.065,length(coffee)+.007*turbulence(coffee*119.));
      diffuseColor.rgb = mix(vec3(.043,.013,.004),vec3(.44,.19,.045),crema*.72);
      roughnessFactor = .19;
    }`,
  "Veined alabaster": `
    vec2 p = salonPoint.xz + salonPoint.y*vec2(.74,.63);
    float vein = turbulence(p*9.) + .37*turbulence(p*24.);
    totalEmissiveRadiance *= .58 + .32*vein - .092*(1.-smoothstep(.003,.056,abs(vein-.69)));
    diffuseColor.rgb *= .74+.22*vein;
    if (salonPoint.y<1.5) diffuseColor.rgb *= .57;`,
  "Champagne fillets": `
    float grain = turbulence(vec2(salonPoint.x+salonPoint.z,salonPoint.y)*vec2(66.,4.));
    roughnessFactor = .26 + grain*.174;
    diffuseColor.rgb *= .86+.12*grain;`
};

export function salonSurfaces(wall: { value: number }): SurfaceMotion {
  return (material, _time, object) => {
    const setHand = clockHand(object);
    if (setHand) {
      object.castShadow = false;
      setHand(wall.value);
      return () => setHand(wall.value);
    }
    if (material.name === "Clock gallery brass") {
      material.color.set("#ffffff");
      material.metalness = .54;
      return;
    }
    const marble = material.name === "Athenaeum Marble";
    const fragment = finishes[material.name];
    if (!fragment && !marble) return;
    material.customProgramCacheKey = () => "salon-" + material.name;
    material.onBeforeCompile = shader => {
      const varying = "varying vec3 salonPoint;\n";
      shader.vertexShader = varying + shader.vertexShader.replace("#include <begin_vertex>", `
        #include <begin_vertex>
        salonPoint = (modelMatrix*vec4(position,1.)).xyz;`);
      shader.fragmentShader = varying + (marble
        ? shader.fragmentShader.replace("#include <opaque_fragment>", highlights + "\n#include <opaque_fragment>")
        : atmosphere + shader.fragmentShader.replace("#include <emissivemap_fragment>", `
            #include <emissivemap_fragment>
            ${fragment}`));
    };
  };
}

export function useSalonSurfaces(paused: boolean) {
  // Sample a single local instant for all 12 hands, including during the
  // progressive model handoff. A paused or reduced-motion clock holds its pose.
  const now = useMemo(() => new Date(), []);
  const wall = useMemo(() => ({ value: dialSeconds(now) }), [now]);
  useFrame(() => {
    if (!paused) {
      now.setTime(Date.now());
      wall.value = dialSeconds(now);
    }
  }, -1);
  return useMemo(() => salonSurfaces(wall), [wall]);
}
