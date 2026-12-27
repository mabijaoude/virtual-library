import { useRef, useContext } from "react";
import { useFrame } from "@react-three/fiber";
import type * as THREE from "three";
import { RoomClock } from "./roomTime";
import { InstancedBoxes } from "./shared";

// A revolving enamel register between two fixed bearings. Cross-sections
// and seats match the eight sectors and the cage made in rooms/deco.py.
function radialParts(count: number, radius: number, y: number,
                     size: (i: number) => [number, number, number]) {
  return Array.from({ length: count }, (_, i) => {
    const a = i * Math.PI * 2 / count;
    return {
      position: [Math.sin(a) * radius, y, Math.cos(a) * radius] as [number, number, number],
      rotation: [0, a, 0] as [number, number, number],
      scale: size(i)
    };
  });
}

const flutes = radialParts(24, 0.671, 2.311, i => [i % 3 ? 0.019 : 0.043, 2.939, 0.04]);
// Clear the fixed enamel uprights (outer radius .734 m) and pass behind
// the clock cases (back at .803 m), even when marks line up with a support.
const marks = radialParts(96, 0.764, 2.294, i => [i % 12 ? 0.013 : 0.04, i % 12 ? 0.077 : 0.162, 0.028]);
const gold = { color: "#dfaa61", metalness: 0.49, roughness: 0.32 };

export function DecoIndexTower() {
  const time = useContext(RoomClock);
  const drum = useRef<THREE.Group>(null);
  const beacon = useRef<THREE.MeshStandardMaterial>(null);
  const light = useRef<THREE.PointLight>(null);
  useFrame(() => {
    if (drum.current) drum.current.rotation.y = time.value * .047;
    const pulse = .973 + Math.sin(time.value * 1.8) * .027;
    if (beacon.current) beacon.current.emissiveIntensity = 1.1 * pulse;
    if (light.current) light.current.intensity = 1.36 * pulse;
  });

  return <group name="Metropolitan register">
    <mesh position-y={0.16} castShadow receiveShadow>
      <cylinderGeometry args={[0.94, 1.04, 0.32, 8]} />
      <meshStandardMaterial color="#212b24" roughness={0.24} metalness={0.16} />
    </mesh>
    <mesh position-y={0.42} castShadow>
      <cylinderGeometry args={[0.82, 0.9, 0.22, 8]} />
      <meshStandardMaterial {...gold} />
    </mesh>
    <group ref={drum}>
      <mesh position-y={2.3} castShadow>
        <cylinderGeometry args={[0.641, 0.659, 3.15, 32]} />
        <meshPhysicalMaterial color="#0a4e42" emissive="#1d8a71" emissiveIntensity={0.29} roughness={0.22} metalness={0.15} clearcoat={0.38} />
      </mesh>
      <InstancedBoxes {...gold} transforms={flutes} />
      <mesh position-y={2.294}>
        <cylinderGeometry args={[0.752, 0.752, 0.232, 64]} />
        <meshStandardMaterial color="#18211d" roughness={0.29} metalness={0.14} />
      </mesh>
      {[-1, 1].map(s => <mesh key={s} position-y={2.294 + s * 0.119} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.755, 0.018, 8, 64]} />
        <meshStandardMaterial {...gold} />
      </mesh>)}
      <InstancedBoxes {...gold} castShadow={false} transforms={marks} />
    </group>
    <mesh position-y={3.92} castShadow>
      <cylinderGeometry args={[0.76, 0.64, 0.18, 8]} />
      <meshStandardMaterial {...gold} />
    </mesh>
    <mesh position-y={4.17} castShadow>
      <cylinderGeometry args={[0.38, 0.62, 0.34, 8]} />
      <meshStandardMaterial color="#20241d" roughness={0.22} metalness={0.24} />
    </mesh>
    <mesh position-y={4.43}>
      <sphereGeometry args={[0.16, 18, 12]} />
      <meshStandardMaterial ref={beacon} color="#ffe4a2" emissive="#ffc96f" emissiveIntensity={1.1} roughness={0.24} toneMapped={false} />
    </mesh>
    <pointLight ref={light} position-y={4.59} color="#ffce83" intensity={1.36} distance={4} decay={2} />
  </group>;
}
