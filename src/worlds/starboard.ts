import * as THREE from "three";
import { rigidMovement, type SurfaceMotion } from "./roomTime";
import { finishMaterial } from "./surfaceFinish";

const berth = new THREE.Vector3(38,9,0);
// An outbound archive courier overtakes the gallery under its own power.
// The two endpoints are beyond the far clip plane, even from the end windows.
export const COURIER_PERIOD = 152;
export const COURIER_CROSSING = 15;
const velocity = new THREE.Vector3(.76, .44, 14.2);
const heading = velocity.clone().normalize();
const alignment = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), heading);

export function courierPose(t: number, pose: THREE.Matrix4) {
  const elapsed = (t + COURIER_PERIOD / 2 - COURIER_CROSSING) % COURIER_PERIOD - COURIER_PERIOD / 2;
  return pose.makeRotationFromQuaternion(alignment).setPosition(
    88 + velocity.x * elapsed, 19.8 + velocity.y * elapsed, velocity.z * elapsed
  );
}

// The meridian and jambs are machined, with a brushed satin finish that
// catches the instrument light. Preserve the colour-coded ceramic insets.
const machineFinish = `
  float scuff = grain(plane * 17.) + .5*grain(plane * 49.);
  float brush = grain(vec2(24. * plane.x, 317. * (pt.y + .33*pt.z)));
  diffuseColor.rgb *= vec3(1.12,1.1,1.06) * (1. + .155 * scuff + .22 * brush);
  surfaceRelief = .00036 * brush;
`;

// Reflection of the pair of ceiling strips in the domed inspection lenses.
// The reveal becomes dark at the edge. The reflected line follows the eye.
const portGlass = `
  vec2 q = vec2(abs(pt.x-4.25)-1.218, pt.y-2.907) / .282;
  vec3 eye = inverseTransformDirection(normalize(vViewPosition), viewMatrix);
  float rad = length(q);
  float height = q.y - .36*eye.y + q.x*q.x*.38 - .19*q.x*eye.x;
  float centre = 1. - smoothstep(.43, .984, rad);
  float highlight = 1. - smoothstep(.016,.047,abs(height-.37));
  highlight += .49 * (1. - smoothstep(.007,.026,abs(height-.464)));
  float mask = 1. - smoothstep(.35,.68, abs(q.x-.65*eye.x));
  diffuseColor.rgb *= .25 + .78 * centre;
  diffuseColor.rgb += vec3(.62,.83,1.) * highlight * mask * centre;
`;

// Grit-blasted ceramic shielding, recessed fasteners and contact shadows
// where the optical housings meet the pressure shell.
const shieldFinish = `
  float bay = mod(pt.z+2.29,4.58)-2.29;
  vec2 panel = vec2(pt.x-12.293, abs(bay));
  vec2 edge = abs(vec2(panel.x, panel.y-1.714)) - vec2(.363,.346);
  float contact = max(1.-smoothstep(.0,.097,max(edge.x,edge.y)),
                      1.-smoothstep(.0,.081,max(abs(panel.x)-.312,panel.y-.614)));
  float shield = 1. - smoothstep(1.23,1.255,pt.y);
  float strip = mod(bay+.7505,1.501)-.7505;
  vec2 head = abs(vec2(panel.x+.26,strip))-vec2(.814,.596);
  float bolt = (1.-smoothstep(.016,.038,length(head))) * shield;
  float seam = (1. - smoothstep(.0, .011,abs(abs(strip)-.469))) * shield;
  float finish = grain(pt.xz*23.) + .38*grain(plane*117.);
  diffuseColor.rgb *= (1. + .19*finish - .47*contact*shield - .45*seam - .78*bolt);
  surfaceRelief = .00064*finish - .002*seam - .0035*bolt;
`;

const deckCoating = `
  vec2 panel = pt.xz;
  vec2 tile = fract(panel * vec2(1./.058,1./.028)) - .5;
  float pad = (1. - smoothstep(.15,.29,length(tile*vec2(1.,.8)))) *
              (1. - smoothstep(.006,.031,length(fwidth(panel))));
  float dust = grain(panel*22.);
  float foot = length(panel-vec2(7.75,0.));
  float contact = 1. - smoothstep(.64,.936,foot);
  diffuseColor.rgb *= (1.+.12*dust-.125*pad) * (1. - .8*contact);
  surfaceRelief = -.00074*pad + .00023*dust;
`;

export const promenadeSurfaces: SurfaceMotion = (material, time, object) => {
  if (["Promenade porcelain","Promenade ribs","Machined azimuth","Transfer fittings"].includes(material.name)) {
    finishMaterial(material, "satin-tooling", machineFinish);
  }
  if (material.name === "Optical guides") finishMaterial(material, "ceramic-shield", shieldFinish);
  if (material.name === "Transfer glass") finishMaterial(material, "inspection-port", portGlass);
  if (material.name === "Arkship Deck") finishMaterial(material, "walkway-grip", deckCoating);
  if (material.name === "Rendezvous strobes") {
    return seconds => {
      material.emissiveIntensity = 1.15 + .66*(.5+.5*Math.sin(2.174*seconds)) ** 3;
    };
  }
  if (!/^Courier[ _]/.test(object.name)) return;
  const marker = material.name === "Courier markers";
  const move = rigidMovement(object, berth);
  const pose = new THREE.Matrix4();
  const center = new THREE.Vector3();
  object.castShadow = false;
  object.receiveShadow = false;
  material.envMapIntensity = .13;
  material.fog = false;

  if (material.name === "Courier plume") {
    material.transparent = true;
    material.depthWrite = false;
    material.blending = THREE.AdditiveBlending;
    material.customProgramCacheKey = () => "courier-exhaust";
    material.onBeforeCompile = shader => {
      shader.uniforms.flightTime = time;
      shader.uniforms.center = { value: center };
      shader.uniforms.heading = { value: heading };
      // World units survive mesh quantization, local axes and packed transforms.
      shader.vertexShader = `
        uniform vec3 center, heading;
        varying float lengthRatio, edge;
        void main() {
          vec4 p = modelMatrix * vec4(position,1.);
          lengthRatio = clamp((-dot(p.xyz-center,heading)-5.28)/7.14,0.,1.);
          vec3 n = normalize(normalMatrix*normal);
          vec4 mv = viewMatrix*p;
          edge = max(0.,dot(n,normalize(-mv.xyz)));
          gl_Position = projectionMatrix*mv;
        }`;
      shader.fragmentShader = `
        uniform float flightTime;
        varying float lengthRatio, edge;
        void main() {
          float core = pow(1.-lengthRatio,2.45);
          float flow = .94 + .06*sin(lengthRatio*28.-flightTime*11.);
          float fade = pow(1.-lengthRatio,1.28)*edge*edge;
          gl_FragColor = vec4(mix(vec3(.025,.19,.86),vec3(.78,1.14,1.42),core),flow*fade);
          #include <colorspace_fragment>
        }`;
    };
  } else {
    material.customProgramCacheKey = () => "courier-sun";
    material.onBeforeCompile = shader => {
      const varying = "varying float starlight;\n";
      shader.vertexShader = varying + shader.vertexShader.replace("#include <beginnormal_vertex>", `
        #include <beginnormal_vertex>
        vec3 sun = normalize(vec3(-.42,.759,-.506));
        starlight = dot(normalize(mat3(modelMatrix)*objectNormal),sun);
      `);
      shader.fragmentShader = varying + shader.fragmentShader.replace("#include <opaque_fragment>", `
        vec3 fill = vec3(.148,.203,.276);
        outgoingLight = (outgoingLight - totalEmissiveRadiance) *
          (fill + 1.34 * max(0.,starlight)) + totalEmissiveRadiance;
        #include <opaque_fragment>
      `);
    };
  }
  return seconds => {
    move(courierPose(seconds, pose));
    center.setFromMatrixPosition(pose);
    if (marker) material.emissiveIntensity = 1.1 + 2.92 * (.5 + .5*Math.sin(2.174*seconds)) ** 6;
  };
};

export function planetPosition(t: number, passSeconds: number, initialPhase: number, place: THREE.Vector3) {
  // Starboard +X points forward in the sky group. The ship passes the
  // giant once, leaving it astern as the sightline opens onto deep space.
  const leg = t / passSeconds + initialPhase - .5;
  return place.set(-242 * leg, 25 + 4.6 * leg, -250 - 21 * leg);
}
