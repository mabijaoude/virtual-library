import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { InstancedBoxes } from "./shared";

// Inlaid latitude bands and fine meridians on a blue enamel sphere.
// Keep the engraving on the existing sphere, without a mesh per line.
function enamelGlobe() {
  const width = 256, height = 128;
  const pixels = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    const latitude = (y + 0.5) / height;
    for (let x = 0; x < width; x++) {
      const longitude = (x + 0.5) / width;
      const major = Math.abs(latitude - 0.5) < 0.014 || Math.abs(latitude - 0.5) > 0.91 / 2;
      const engraved = Math.min(Math.abs(longitude * 12 - Math.round(longitude * 12)),
        Math.abs(latitude * 6 - Math.round(latitude * 6))) < 0.037;
      const glow = Math.sin(latitude * Math.PI);
      const color = major ? [255, 213, 127] : engraved ? [146, 213, 230]
        : [17 + 28*glow, 65 + 76*glow, 103 + 87*glow];
      pixels.set([...color, 255], (y * width + x) * 4);
    }
  }
  const map = new THREE.DataTexture(pixels, width, height);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

// A daylight armillary: a grounded dial, a fixed meridian and a slowly
// turning inner orbit. All details share the existing desk's footprint.
export function ModernDaylightIndex({ reducedMotion }: { reducedMotion: boolean }) {
  const orbit = useRef<THREE.Group>(null);
  const globe = useMemo(enamelGlobe, []);
  useEffect(() => () => globe.dispose(), [globe]);
  const dial = useMemo(() => Array.from({ length: 60 }, (_, i) => {
    const angle = i / 60 * Math.PI * 2;
    return { position: [Math.sin(angle) * 1.42, 1.565, Math.cos(angle) * 1.42] as [number, number, number],
      scale: [0.018, 0.012, i % 5 === 0 ? 0.16 : 0.065] as [number, number, number],
      rotation: [0, angle, 0] as [number, number, number] };
  }), []);
  const label = useMemo(() => {
    const canvas = document.createElement("canvas"); canvas.width = 768; canvas.height = 160;
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#25323a"; context.fillRect(0, 0, 768, 160);
    context.textAlign = "center"; context.fillStyle = "#e6dfcc";
    context.font = "500 36px sans-serif"; context.fillText("THE DAYLIGHT INDEX", 384, 65);
    context.fillStyle = "#9dbbc5"; context.font = "22px sans-serif";
    context.fillText("LIGHT  /  TIME  /  PERSPECTIVE", 384, 112);
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }, []);
  useEffect(() => () => label.dispose(), [label]);
  useFrame((_, delta) => { if (!reducedMotion && orbit.current) orbit.current.rotation.y += delta * 0.075; });
  return <group name="Daylight armillary" raycast={() => null}>
    <mesh position={[0, 1.32, 0]}><cylinderGeometry args={[1.73, 1.73, 0.35, 96]} />
      <meshStandardMaterial color="#35434a" metalness={0.31} roughness={0.32} /></mesh>
    <mesh position={[0, 1.505, 0]}><cylinderGeometry args={[1.69, 1.73, 0.06, 96]} />
      <meshStandardMaterial color="#c2b390" metalness={0.38} roughness={0.3} /></mesh>
    <mesh position={[0, 1.54, 0]}><cylinderGeometry args={[1.59, 1.59, 0.025, 96]} />
      <meshStandardMaterial color="#243d4c" metalness={0.48} roughness={0.38} /></mesh>
    <InstancedBoxes transforms={dial} color="#d4c49c" metalness={0.41} roughness={0.32} castShadow={false} />
    {[1.24, 1.62].map(radius => <mesh key={radius} position={[0, 1.562, 0]} rotation-x={Math.PI / 2}>
      <torusGeometry args={[radius, 0.008, 8, 96]} />
      <meshStandardMaterial color="#c2b390" metalness={0.41} roughness={0.3} /></mesh>)}
    <mesh position={[0, 1.64, 0]}><cylinderGeometry args={[0.32, 0.42, 0.17, 48]} />
      <meshStandardMaterial color="#bec7c7" metalness={0.44} roughness={0.26} /></mesh>
    <mesh position={[0, 1.88, 0]}><cylinderGeometry args={[0.075, 0.13, 0.35, 24]} />
      <meshStandardMaterial color="#667e89" metalness={0.44} roughness={0.26} /></mesh>
    <group position={[0, 2.73, 0]}>
      <mesh><torusGeometry args={[0.84, 0.037, 12, 96]} />
        <meshStandardMaterial color="#ddb974" metalness={0.42} roughness={0.26} /></mesh>
      <group ref={orbit} rotation-y={0.65}>
        <mesh rotation-x={0.38}><torusGeometry args={[0.72, 0.025, 12, 96]} />
          <meshStandardMaterial color="#2071a0" metalness={0.35} roughness={0.25} /></mesh>
        <mesh rotation-x={Math.PI / 2}><torusGeometry args={[0.57, 0.019, 12, 80]} />
          <meshStandardMaterial color="#cbd8d8" metalness={0.44} roughness={0.24} /></mesh>
        <mesh position={[0.67, 0, 0]}><sphereGeometry args={[0.065, 20, 12]} />
          <meshStandardMaterial color="#dbb66d" metalness={0.41} roughness={0.26} /></mesh>
      </group>
      <mesh><sphereGeometry args={[0.283, 24, 16]} />
        <meshStandardMaterial map={globe} emissive="#2f6a88" emissiveIntensity={0.24} metalness={0.18} roughness={0.28} /></mesh>
      <mesh><cylinderGeometry args={[0.022, 0.022, 1.73, 16]} />
        <meshStandardMaterial color="#c7d0cf" metalness={0.44} roughness={0.25} /></mesh>
      {[-0.85, 0.85].map(y => <mesh key={y} position={[0, y, 0]} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.075, 0.075, 0.11, 24]} />
        <meshStandardMaterial color="#c2b390" metalness={0.44} roughness={0.27} /></mesh>)}
    </group>
    <mesh position={[0, 1.58, 1.04]} rotation-x={-Math.PI / 2}>
      <planeGeometry args={[0.94, 0.196]} /><meshBasicMaterial map={label} /></mesh>
  </group>;
}
