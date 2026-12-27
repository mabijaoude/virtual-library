import { agedMetal } from "./atelierFinishes";
import { finishMaterial } from "./surfaceFinish";
import { useContext, useEffect, useMemo } from "react";
import * as THREE from "three";
import { atmosphere } from "./atmosphere";
import { RoomClock, type SurfaceMotion } from "./roomTime";

// Stops are 21.13 m from the midpoint. Allow for the full 2.25 m nose
// and ease each car to a halt before it meets the buffers.
export function carrierStation(west: boolean, seconds: number) {
  return 18.62 * Math.sin(west ? .163 * seconds + .394 : -.145 * seconds - .026);
}

// Mill scale, old seams and rain tracks are anchored to the building.
// Avoid baking moving shadows across the paths of the ore carriers.
const millSteel = `
  float drips = grain(vec2(pt.z+.63*pt.x,pt.y*.064)*41.);
  float pocks = rawGrain(plane*126.);
  float oxide = grain(plane*4.4) + .29*drips + .27*pocks;
  vec3 paint = mix(diffuseColor.rgb,vec3(.159,.064,.022),.59*smoothstep(.175,.52,oxide));
  float damp = .39*(1.-smoothstep(.0,.42,pt.y));
  diffuseColor.rgb = paint*(1.07 + .32*drips + .19*pocks - damp);
  surfaceRelief = .00128*pocks;
`;

const foundryYard = `
  vec2 face = vec2(pt.z+pt.x*.675,pt.y);
  float run = grain(face*vec2(5.1,.56));
  float dirt = grain(face*2.13)+.66*run+.26*grain(face*22.);
  float joint = abs(fract(pt.y*.76+.24)-.5);
  float scale = (1.-smoothstep(.004,.025,joint))*(1.-smoothstep(.015,.082,fwidth(pt.y)));
  diffuseColor.rgb *= 1.37+.57*run+.78*dirt-.37*scale;
  diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.134,.049,.021),.57*smoothstep(.28,.68,dirt));
  float stripe = abs(fract((pt.z+pt.y)*1.61)-.5);
  if(abs(abs(pt.x)-15.416)<.021 && pt.y>-.098 && pt.y<.209 && stripe<.203){
    diffuseColor.rgb = vec3(.626,.244,.025)*(.67+.36*dirt);
  }
`;

export const millSurfaces: SurfaceMotion = (material, time, object) => {
  const name = material.name;
  const mobile = /^(West|East) (billet carrier|rolling heat)$/.test(name);
  const lamps = name === "Ruby lights" || name === "Factory windows";
  const iron = ["Ironworks", "Transfer track", "Copper separators"].includes(name);
  if (name === "Mill iron" || name === "Oil enamel" || name === "Deck joints") {
    finishMaterial(material, "mill-scale", millSteel);
  }
  if (name === "Valve bronze" || name === "Machined edges") finishMaterial(material, "milling", agedMetal);
  if (!(mobile || iron || lamps)) return;

  // Draw the spill on receivers only. No extra shadow maps or room lights.
  const stations = { value: new THREE.Vector2(carrierStation(true, 0), carrierStation(false, 0)) };
  material.customProgramCacheKey = () => "rolling-mill-" + name;
  material.onBeforeCompile = shader => {
    shader.uniforms.roomTime = time;
    shader.uniforms.stations = stations;
    const varying = "varying vec3 millPoint;\n";
    shader.vertexShader = varying + shader.vertexShader.replace("#include <project_vertex>", `
      millPoint = (modelMatrix * vec4(transformed,1.)).xyz;
      #include <project_vertex>
    `);
    const illumination = lamps ? `
      // Alarm glass is shared with two fixed interior relay panels.
      if (abs(millPoint.x) > 21.) {
        float phase = 1.35 * roomTime + millPoint.z * .83;
        ${name === "Ruby lights" ? `
          totalEmissiveRadiance *= .53 + 5.2 * pow(.5 + .5*cos(phase), 5.);
        ` : `
          totalEmissiveRadiance *= 1.15 + .26*sin(phase) + .17*sin(2.02*phase + millPoint.y);
        `}
      }
    ` : `
      float station = millPoint.x < 0. ? stations.x : stations.y;
      vec3 p = vec3(abs(millPoint.x) - 16.25, millPoint.y - 1.49, millPoint.z - station);
      float warm = dot(p,p*vec3(.29,.69,.18));
      float scale = fract(52.982 * fract(dot(floor(millPoint.yz * 72.), vec2(.06711,.005837))));
      ${name.endsWith("rolling heat") ? `
        float edge = abs(fract((millPoint.y - 1.015)/.214) - .5);
        totalEmissiveRadiance *= vec3(.97,.51,.28) * (1.08 - 1.25*edge + .12*scale);
      ` : `
        float spacing = mod(millPoint.z,7.06) - 3.53;
        vec3 lamp = vec3(abs(millPoint.x) - 19.429, millPoint.y - 6.54, spacing);
        float teal = (1. - smoothstep(6.5,7.1,millPoint.y)) / (1.+dot(lamp,lamp));
        totalEmissiveRadiance += vec3(.094,.425,.53) * teal;
        // Shielding and bogies are dark on the viewer's side. Only a
        // little of the orange bounce should reach their upward faces.
        float spill = ${mobile ? ".034 + .075 * smoothstep(.6,1.3,millPoint.y)" : ".48"};
        totalEmissiveRadiance += spill * vec3(1.,.134,.019) / (1.+warm*warm);
        diffuseColor.rgb *= .83 + .24*scale;
      `}
    `;
    shader.fragmentShader = varying + "uniform float roomTime; uniform vec2 stations;\n" +
      shader.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n" + illumination);
  };
  // Translate in the room frame even when the model has been quantized
  // under a rotated node. The heat and the frame take identical offsets.
  if (lamps) return;
  if (iron) finishMaterial(material,"castings",foundryYard);
  object.updateWorldMatrix(true, false);
  const rest = object.position.clone();
  const unit = new THREE.Vector3(0,0,1);
  if (object.parent) unit.applyMatrix3(new THREE.Matrix3().setFromMatrix4(object.parent.matrixWorld).invert());
  return seconds => {
    const at = stations.value.set(carrierStation(true, seconds), carrierStation(false, seconds));
    if (mobile) object.position.copy(rest).addScaledVector(unit, object.name.startsWith("West") ? at.x : at.y);
  };
};

// Outlet centres, radius and rise in room metres. The lowest three match
// the separator nozzles. The others are the open crowns of the mill stacks.
export const outlets = [
  [-21.52,2.57,5.86,.218,5.1], [-21.52,2.57,-1.08,.218,4.4], [21.52,2.57,.74,.218,5.6],
  [-25.747,5.495,-10.025,1.419,15], [-29.303,10.063,-2.426,.949,12],
  [-25.795,11.353,8.111,1.339,13], [-29.074,11.742,12.258,1.378,15],
  [25.71,10.485,-11.769,1.292,14], [26.929,7.823,2.952,1,12], [31.199,9.906,12.714,1.136,14]
];

function steamGeometry() {
  const positions: number[] = [], uv: number[] = [], sources: number[] = [], indices: number[] = [];
  outlets.forEach(([x,y,z,r,h], i) => {
    const span = .46*h + r;
    for (const [s,t] of [[-1,0],[1,0],[1,1],[-1,1]]) {
      positions.push(x, y+t*h, z+s*span);
      uv.push(s,t);
      sources.push(i*13.47, r/span);
    }
    for (const j of [0,1,2,0,2,3]) indices.push(i*4+j);
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv,2));
  geometry.setAttribute("source", new THREE.Float32BufferAttribute(sources,2));
  return geometry.setIndex(indices);
}

export function MillSteam() {
  const time = useContext(RoomClock);
  const geometry = useMemo(steamGeometry, []);
  const uniforms = useMemo(() => ({ time }), [time]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh name="Steam above the service bridges" geometry={geometry} raycast={() => null}>
    <shaderMaterial transparent depthWrite={false} side={THREE.DoubleSide} forceSinglePass uniforms={uniforms}
      vertexShader={`
        attribute vec2 source;
        varying vec4 tube;
        void main() {
          tube = vec4(uv, source);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
        }
      `}
      fragmentShader={`
        uniform float time;
        varying vec4 tube;
        ${atmosphere}
        void main() {
          float y = tube.y;
          float seed = tube.z;
          float low = 1. - step(.18,tube.w);
          float t = time * mix(.19, .31, low);
          float offset = y * y * .56 + .077*y*sin(7.*y-2.5*t+seed);
          float x = tube.x - offset;
          float w = tube.w + y * .5;
          if (abs(x)>1.43*w) discard;
          float density = billows(vec2(seed + x*4.9, 6.2*(y-t) + seed));
          x += (density-.5)*.48*y;
          float plume = 1.-smoothstep(.05,1.24,abs(x)/w);
          float jet = .77 + .23*sin(3.5*t+seed-3.6*y);
          float fade = smoothstep(.0,.031,y)*(1.-smoothstep(.06,.93,y))*(1.-smoothstep(.83,.99,abs(tube.x)));
          float alpha = plume*jet*fade*mix(.57,1.07,low)*smoothstep(.026,.67,density);
          vec3 color = mix(vec3(.14,.226,.29),vec3(.33,.48,.54),density);
          color += vec3(.6,.127,.021) * exp(-10. * y) + low * vec3(.13,.22,.23);
          gl_FragColor = vec4(color,alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`} />
  </mesh>;
}
