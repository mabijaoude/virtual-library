import * as THREE from "three";
import { rigidMovement, type SurfaceMotion } from "./roomTime";
import { finishMaterial } from "./surfaceFinish";

const berth = new THREE.Vector3(38,9,0);
const tau = Math.PI * 2;

// A closed relative path alongside the pressure windows. The fore and aft
// passes have different distances and speeds across the field of view.
export function tenderPose(t: number, pose: THREE.Matrix4, angles: THREE.Euler) {
  const phase = (t - 10.6) * tau / 104;
  angles.set(.073 * Math.cos(phase), .21 * Math.sin(phase + .41), .19 + .174 * Math.sin(phase));
  return pose.makeRotationFromEuler(angles).setPosition(
    42 - 8.9 * Math.cos(phase), 9.5 + 1.9 * Math.sin(2*phase+.5), -25 * Math.sin(phase)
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

export const tenderSurfaces: SurfaceMotion = (material, _time, object) => {
  if (["Promenade porcelain","Promenade ribs","Machined azimuth","Transfer fittings"].includes(material.name)) {
    finishMaterial(material, "satin-tooling", machineFinish);
  }
  if (material.name === "Transfer glass") finishMaterial(material, "inspection-port", portGlass);
  if (material.name === "Arkship Deck") finishMaterial(material, "walkway-grip", deckCoating);
  if (material.name === "Rendezvous strobes") {
    return seconds => {
      material.emissiveIntensity = 1.15 + .66*(.5+.5*Math.sin(2.174*seconds)) ** 3;
    };
  }
  // The optimizer gives the latch mesh the same finish as the window guides.
  // GLTFLoader converts spaces in node names to underscores.
  if (!/^Tender[ _]/.test(object.name)) return;
  const beacon = material.name === "Tender tail markers";
  const move = rigidMovement(object, berth);
  const pose = new THREE.Matrix4(), angles = new THREE.Euler();
  object.castShadow = false;
  object.receiveShadow = false;
  material.envMapIntensity = .16;
  material.fog = false;
  material.customProgramCacheKey = () => "tender-sun";
  material.onBeforeCompile = shader => {
    const varying = "varying float starLight;\n";
    shader.vertexShader = varying + shader.vertexShader.replace("#include <beginnormal_vertex>", `
      #include <beginnormal_vertex>
      vec3 sun = normalize(vec3(-.42,.759,-.506));
      starLight = dot(normalize(mat3(modelMatrix)*objectNormal),sun);
    `);
    shader.fragmentShader = varying + shader.fragmentShader.replace("#include <opaque_fragment>", `
      vec3 fill = vec3(.093,.146,.204);
      outgoingLight = (outgoingLight - totalEmissiveRadiance) *
        (fill + 1.18 * max(0.,starLight)) + totalEmissiveRadiance;
      #include <opaque_fragment>
    `);
  };
  return seconds => {
    move(tenderPose(seconds, pose, angles));
    if (beacon) material.emissiveIntensity = 1.1 + 2.92 * (.5 + .5*Math.sin(2.174*seconds)) ** 6;
  };
};

export function planetPosition(t: number, passSeconds: number, initialPhase: number, place: THREE.Vector3) {
  // One continuous drift across the side windows. A modulo applied directly
  // to x would teleport a visible gas giant across the gallery.
  const p = Math.PI * (t/passSeconds + initialPhase - .5);
  return place.set(-38.7 * Math.sin(p), 25 + 3.35 * Math.sin(2*p), -250);
}

export function satellitePosition(t: number, place: THREE.Vector3) {
  const p = t * tau / 132 - .37;
  return place.set(-35.8 * Math.cos(p), 3.6 * Math.sin(p+.64), 35.8 * Math.sin(p));
}
