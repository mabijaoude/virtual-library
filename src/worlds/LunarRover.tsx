import { surface } from "./surfaceFinish";
import { useContext, useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { ResolvedQuality } from "./types";
import { RoomClock } from "./roomTime";
import { rollingGrousers, surveyDistance, surveyPosition } from "./polarSurvey";
import { LUNAR_ROVER, lunarHeight } from "./lunarTerrain";

type Point = [number, number, number];
const finishes = {
  hull: { color: "#c6c8c1", metalness: 0.42, roughness: 0.48 },
  frame: { color: "#90a2a6", metalness: 0.49, roughness: 0.4 },
  insulation: { color: "#b58a48", metalness: 0.62, roughness: 0.45 },
  solar: { color: "#142c4c", metalness: 0.3, roughness: 0.32 },
  rubber: { color: "#545857", metalness: 0.08, roughness: 0.93 },
  optics: { color: "#87d3de", metalness: 0.3, roughness: 0.2, emissive: "#397782", emissiveIntensity: 2.76 }
} as const;
type Finish = keyof typeof finishes;

const lunarDust = surface(`
  float wear = grain(plane*17.) + .48*grain(plane*57.);
  float soil = (1.-smoothstep(.33,.91,pt.y))*(.36+.36*wear);
  diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.166,.156,.135),soil);
  diffuseColor.rgb *= 1.+.31*wear;
`,undefined,"mesh");

// Static fittings are merged by finish: a detailed vehicle with six draw batches.
export function createRoverFittings(quality: ResolvedQuality) {
  const parts: Record<Finish, THREE.BufferGeometry[]> = { hull: [], frame: [], insulation: [], solar: [], rubber: [], optics: [] };
  const add = (finish: Finish, geometry: THREE.BufferGeometry, position: Point, rotation: Point = [0, 0, 0]) => {
    geometry.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...position),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)), new THREE.Vector3(1, 1, 1)));
    parts[finish].push(geometry.toNonIndexed());
    geometry.dispose();
  };
  const box = (finish: Finish, position: Point, size: Point, rotation?: Point) => add(finish, new THREE.BoxGeometry(...size), position, rotation);
  const strut = (a: Point, b: Point, radius: number, finish: Finish = "frame") => {
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b), delta = end.clone().sub(start);
    const geometry = new THREE.CylinderGeometry(radius, radius, delta.length(), 8);
    geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize()));
    const centre = start.add(end).multiplyScalar(0.5);
    add(finish, geometry, [centre.x, centre.y, centre.z]);
  };
  box("frame", [0, 0.53, 0], [1.68, 0.16, 1.64]);
  box("hull", [0, 0.8, 0], [1.78, 0.4, 1.86]);
  box("insulation", [0, 1.04, -0.2], [1.56, 0.16, 1.23]);
  box("hull", [-0.42, 1.24, -0.35], [0.55, 0.26, 0.66]);
  box("frame", [0.42, 1.21, -0.39], [0.54, 0.2, 0.67]);
  for (let i = 0; i < 8; i++) box("hull", [0.42, 1.326, -0.66 + i * 0.075], [0.5, 0.018, 0.018]);
  // The camera boom, isolated radiator vanes and the sample drawer
  // all sit inboard of the panel tips. They share the six rover finishes.
  box("frame", [0,.798,.939],[.913,.294,.039]);
  box("hull", [0,.797,.97],[.861,.226,.031]);
  box("insulation", [0,.804,.995],[.343,.046,.024]);
  for (const d of [-1,1]) {
    for (const h of [.736,.875]) {
      box("frame",[d*.342,h,.996],[.052,.032,.023]);
    }
    for (let j=0;j<10;j++) {
      box("frame",[d*.897,.783,.068*j-.307],[.041,.242,.027],[.26,0,0]);
    }
    strut([d*.807,.598,.95],[d*.443,.639,1.144],.028);
    strut([d*.443,.639,1.144],[0,.642,1.144],.028);
    strut([d*.66,.982,-.73],[d*.258,1.627,-.522],.022);
    strut([d*.258,1.627,-.522],[0,1.677,-.523],.019);
    strut([d*.183,1.239,.68],[0,1.595,.641],.018);
    strut([d*.181,1.24,.68],[d*.181,.955,.68],.016);
    box("insulation",[d*.77,.985,.724],[.146,.07,.258]);
  }
  // Front stereo navigation cameras and two recessed work lights.
  strut([0, 0.98, 0.64], [0, 1.63, 0.64], 0.045);
  box("hull", [0, 1.68, 0.66], [0.52, 0.18, 0.19]);
  box("frame",[0,1.784,.707],[.613,.03,.297]);
  box("insulation",[0,1.812,.615],[.256,.025,.166]);
  for (const x of [-0.17, 0.17]) {
    add("frame", new THREE.CylinderGeometry(0.069, 0.069, 0.06, 16), [x, 1.68, 0.78], [Math.PI / 2, 0, 0]);
    add("optics", new THREE.CylinderGeometry(0.05, 0.05, 0.012, 16), [x, 1.68, 0.815], [Math.PI / 2, 0, 0]);
  }
  for (const x of [-0.67, 0.67]) {
    box("frame", [x, 0.83, 0.96], [0.3, 0.18, 0.09]);
    box("optics", [x, 0.84, 1.01], [0.22, 0.09, 0.025]);
  }
  // Suspension arms, hub covers, and raised tire grousers.
  for (const x of [-1.08, 1.08]) for (const z of [-0.68, 0.68]) {
    strut([Math.sign(x) * 0.63, 0.65, z * 0.42], [x, 0.38, z], 0.075);
    strut([Math.sign(x) * 0.77, 0.83, z * 0.65], [x * 0.93, 0.4, z], 0.035, "insulation");
    add("frame", new THREE.CylinderGeometry(0.21, 0.21, 0.035, 16), [x + Math.sign(x) * 0.155, 0.38, z], [0, 0, Math.PI / 2]);
    add("insulation", new THREE.CylinderGeometry(0.075, 0.075, 0.043, 12), [x + Math.sign(x) * 0.18, 0.38, z], [0, 0, Math.PI / 2]);
    const outer = x + Math.sign(x)*.169;
    add("hull",new THREE.TorusGeometry(.253,.022,6,24), [outer,.38,z],[0,Math.PI/2,0]);
    add("frame",new THREE.TorusGeometry(.313,.013,5,24),[outer,.38,z],[0,Math.PI/2,0]);
    for(let j=0;j<8;j++) {
      const a = j*Math.PI/4;
      // Fit the fasteners to the non-rotating hub cover.
      add("insulation",new THREE.CylinderGeometry(.016,.016,.025,6),
        [outer,.38+.148*Math.sin(a),z+.148*Math.cos(a)],[0,0,Math.PI/2]);
    }
    const treadCount = quality === "lite" ? 14 : 24;
    for (let i = 0; i < treadCount; i++) {
      const angle = i / treadCount * Math.PI * 2;
      box("rubber", [x, 0.38 + Math.cos(angle) * 0.418, z + Math.sin(angle) * 0.418], [0.29, 0.026, 0.042], [angle, 0, 0]);
    }
  }
  // Individually divided solar cells and the supporting outriggers.
  for (const side of [-1, 1]) {
    strut([side * 0.62, 0.91, -0.2], [side * 1.65, 1.19, -0.2], 0.045);
    box("hull", [side * 1.58, 1.2, -0.12], [1.26, 0.055, 1.34]);
    for (let row = 0; row < 5; row++) for (let col = 0; col < 5; col++) {
      box("solar", [side * 1.58 + (col - 2) * 0.239, 1.234, -0.12 + (row - 2) * 0.251], [0.224, 0.015, 0.234]);
    }
    for (const z of [-0.6, 0.36]) box("frame", [side * 1.58, 1.248, z], [1.19, 0.01, 0.012]);
  }
  // Mast, cable raceway, sample canisters, and a folded sampling arm.
  strut([0, 1.08, -0.51], [0, 1.98, -0.51], 0.055);
  strut([-0.69, 0.99, 0.54], [-0.76, 1.28, 0.14], 0.055);
  strut([-0.76, 1.28, 0.14], [-0.62, 1.33, -0.3], 0.043);
  box("insulation", [-0.61, 1.33, -0.37], [0.16, 0.14, 0.24]);
  for (const x of [0.2, 0.47, 0.7]) {
    add("hull", new THREE.CylinderGeometry(0.09, 0.09, 0.24, 12), [x, 1.15, 0.51]);
    add("insulation", new THREE.CylinderGeometry(0.095, 0.095, 0.027, 12), [x, 1.28, 0.51]);
  }
  return (Object.keys(parts) as Finish[]).map((finish) => {
    const geometry = mergeGeometries(parts[finish]);
    parts[finish].forEach((part) => part.dispose());
    if (!geometry) throw new Error("Unable to assemble rover fittings");
    return { finish, geometry };
  });
}

export function LunarSurveyRover({ quality, reducedMotion }: { quality: ResolvedQuality; reducedMotion: boolean }) {
  const time = useContext(RoomClock);
  const dish = useRef<THREE.Group>(null);
  const rover = useRef<THREE.Group>(null);
  const point = useMemo(() => surveyPosition(surveyDistance(0), new THREE.Vector2()), []);
  const roll = useMemo(() => ({ value: 0 }), []);
  const grousers = useMemo(() => rollingGrousers(roll), [roll]);
  const fittings = useMemo(() => createRoverFittings(quality), [quality]);
  const profile = useMemo(() => Array.from({ length: 12 }, (_, i) => {
    const radius = i / 11 * 0.62;
    return new THREE.Vector2(radius, radius * radius * 0.48);
  }), []);
  useEffect(() => () => fittings.forEach(({ geometry }) => geometry.dispose()), [fittings]);
  useFrame(() => {
    if (!rover.current) return;
    const distance = surveyDistance(time.value);
    surveyPosition(distance, point);
    rover.current.position.x = point.x;
    rover.current.position.z = point.y;
    const angle = roll.value = distance / (.42 * LUNAR_ROVER.scale);
    for (const part of rover.current.children) {
      if (part.name === "Rover tire") part.rotation.x = angle;
    }
    if (!reducedMotion && dish.current) dish.current.rotation.y = .3 + Math.sin(time.value * .195) * .63;
  });
  return <group ref={rover} name="Lunar survey rover"
    position={[point.x, lunarHeight(point.x, point.y) + 0.043, point.y]}
    rotation-y={LUNAR_ROVER.yaw} scale={LUNAR_ROVER.scale}>
    {fittings.map(({ finish, geometry }) => <mesh key={finish} name={`Rover ${finish} fittings`} geometry={geometry}>
      <meshStandardMaterial {...finishes[finish]} envMapIntensity={0.26}
        {...(finish === "rubber" ? { onBeforeCompile: grousers } :
          { onBeforeCompile: lunarDust, customProgramCacheKey: () => "regolith-dust" })} />
    </mesh>)}
    {[-1.08, 1.08].flatMap((x) => [-0.68, 0.68].map((z) => <mesh key={`${x}-${z}`} name="Rover tire" position={[x, 0.38, z]} rotation-z={Math.PI / 2}>
      <cylinderGeometry args={[0.42, 0.42, 0.28, 24]} />
      <meshStandardMaterial {...finishes.rubber} envMapIntensity={0} />
    </mesh>))}
    <group ref={dish} name="Steerable survey antenna" position={[0, 2.05, -0.51]} rotation-y={0.3}>
      <group rotation-x={Math.PI / 2 - 0.36}>
        <mesh><latheGeometry args={[profile, quality === "lite" ? 28 : 48]} />
          <meshStandardMaterial color="#c9ccc4" side={THREE.DoubleSide} metalness={0.52} roughness={0.43} />
        </mesh>
        <mesh position={[0, 0.22, 0]}><cylinderGeometry args={[0.018, 0.025, 0.44, 8]} />
          <meshStandardMaterial color="#6b7373" metalness={0.6} roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.44, 0]}><sphereGeometry args={[0.055, 12, 8]} />
          <meshStandardMaterial color="#be9856" metalness={0.62} roughness={0.4} />
        </mesh>
      </group>
    </group>
  </group>;
}
