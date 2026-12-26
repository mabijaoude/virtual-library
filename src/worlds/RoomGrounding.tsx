import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { WorldDefinition, WorldId } from "./types";
import { GOTHIC_FIXTURES } from "./gothicPlan";
import { RENAISSANCE_COLUMN_Z } from "./renaissanceArchitecture";

type Footprint = readonly [x: number, z: number, width: number, depth: number, yaw?: number];

// Contact shading is available in every tier. These footprints follow the fixed
// furnishings, never the walkable aisles, and add one draw call without downloads.
const FURNITURE: Record<WorldId, readonly Footprint[]> = {
  heritage: [[0, 1.2, 2.9, 2.1], [-1.8, 2.45, 1.42, 1.25, -0.2], [1.8, 2.45, 1.42, 1.25, 0.2], [0, -9.52, 5.34, 2.36]],
  gothic: GOTHIC_FIXTURES.map(({ x, z, radius }) => [x, z, radius * 3.5, radius * 3.5]),
  modern: [[0, 0, 5.92, 5.92], [-5.2, 2.8, 3.73, 1.32], [5.2, 2.8, 3.73, 1.32],
    [-6.2, -5.7, 1.47, 1.47], [6.2, 5.7, 1.47, 1.47], [6.6,8.82,5.41,1.95]],
  renaissance: [[0, 0, 4.86, 4.86], [0, -9.7, 3.9, 0.95],
    ...[-5.25, 5.25].flatMap(x => RENAISSANCE_COLUMN_Z.map(z => [x, z, 1.32, 1.32] as const))],
  deco: [[0, 0, 2.1, 2.1], [-2.65, -2.65, 1.25, 1.25], [2.65, -2.65, 1.25, 1.25], [-3.85, -1.65, 0.9, 0.9], [3.85, -1.65, 0.9, 0.9]],
  foundry: [[0, 3.35, 5.45, 2.43], [-5.4,9.76,4.36,1.15], [5.4,9.76,4.36,1.15]],
  lunar: [[0, 0.2, 3.6, 2.1], [-5.2, -7.8, 2.4, 1.4], [5.2, -7.8, 2.4, 1.4], [-1.8, 1.75, 1.45, 1.3], [1.8, 1.75, 1.45, 1.3]],
  arkship: [[7.75, 0, 1.73, 1.73], [7.15, -4.5, 1.45, 1.3, Math.PI / 2 - 0.34], [7.15, 4.5, 1.45, 1.3, Math.PI / 2 + 0.34], [0, -13, 9.3, 1.95]],
  alexandria: [[0, 0, 2.6, 2.6], [-3.75, -7, 2.7, 1.2], [3.75, -7, 2.7, 1.2], [-4.5, -5.9, 0.95, 0.95], [4.5, -5.9, 0.95, 0.95], [-5.9, -5.8, 1, 1], [5.9, -5.8, 1, 1],
    ...[-6.8, -3.4, 0, 3.4, 6.8].map(x => [x, -10.35, 1.25, 1.25] as const)]
};

const WINDOW_LIGHT: Partial<Record<WorldId, readonly Footprint[]>> = {
  heritage: [[-5.6, -6.7, 2.4, 4.6, -0.16], [5.6, -6.7, 2.4, 4.6, -0.16]],
  gothic: [[0, -6.5, 3.8, 7.0]],
  renaissance: [[-4.6, -1.8, 2.8, 8.4, -0.22], [0, -1.8, 2.8, 8.4, -0.22], [4.6, -1.8, 2.8, 8.4, -0.22]],
  lunar: [[-4.5, -5.0, 3.6, 5.8, -0.4], [1.0, -5.0, 3.6, 5.8, -0.4], [6.5, -5.0, 3.6, 5.8, -0.4]],
  arkship: [-8.85, -3.15, 2.55, 8.25].map(z => [8.27, z, 4.35, 5.35, -0.08] as const)
};

// Project the openings between the seven limestone columns onto the floor.
// The parapet cuts off the nearest metre and the penumbra widens inland.
function LoggiaLight() {
  return (
    <mesh position={[0, 0.024, -5.9]} rotation-x={-Math.PI / 2} raycast={() => null}>
      <planeGeometry args={[22, 9]} />
      <shaderMaterial transparent depthWrite={false} blending={THREE.AdditiveBlending}
        vertexShader={`
          varying vec2 floorPoint;
          void main() {
            vec4 p = modelMatrix * vec4(position, 1.0);
            floorPoint = p.xz;
            gl_Position = projectionMatrix * viewMatrix * p;
          }`}
        fragmentShader={`
          varying vec2 floorPoint;
          void main() {
            float d = floorPoint.y + 10.35;
            float x = floorPoint.x - 0.38 * d;
            float edge = abs(mod(x + 1.7, 3.4) - 1.7);
            float soft = 0.024 + 0.022 * d;
            float lit = smoothstep(0.3 - soft, 0.3 + soft, edge)
              * smoothstep(0.89, 1.15, d) * (1.0 - smoothstep(6.1, 7.2, d))
              * (1.0 - smoothstep(9.6, 10.2, abs(x)))
              * (1.0 - smoothstep(9.8, 10.98, abs(floorPoint.x)));
            gl_FragColor = vec4(1.0, 0.78, 0.39, 0.16 * lit);
          }`} />
    </mesh>
  );
}

export function RoomGrounding({ world }: { world: WorldDefinition }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const footprints = useMemo<Footprint[]>(() => [
    ...world.bays.map((bay): Footprint => [
      bay.position[0] + Math.sin(bay.rotationY) * 0.14,
      bay.position[2] + Math.cos(bay.rotationY) * 0.14,
      bay.width + 0.3, 1.15, bay.rotationY
    ]),
    ...FURNITURE[world.id]
  ].flatMap<Footprint>(([x, z, width, depth, yaw = 0]) => {
    // A wider penumbra and a contact core. Bias the soft lobe away from the
    // room's primary source. Both share the same instanced draw.
    const [lx, , lz] = world.scene.keyPosition;
    const length = Math.max(1, Math.hypot(lx, lz));
    return [
      [x, z, width * 1.08, depth * 1.1, yaw],
      [x - 0.23 * lx / length, z - 0.23 * lz / length, width + 1.36, depth + 1.02, yaw]
    ];
  }), [world]);
  const mask = useMemo(() => {
    const size = 64;
    const data = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const u = 2 * x / (size - 1) - 1, v = 2 * y / (size - 1) - 1;
      const edge = Math.pow(u ** 6 + v ** 6, 1 / 6);
      const alpha = Math.pow(Math.max(0, 1 - edge ** 3.6), 2);
      const offset = (y * size + x) * 4;
      data[offset] = data[offset + 1] = data[offset + 2] = 255;
      data[offset + 3] = Math.round(alpha * 255);
    }
    const texture = new THREE.DataTexture(data, size, size);
    texture.magFilter = texture.minFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    return texture;
  }, []);
  useEffect(() => () => mask.dispose(), [mask]);
  useEffect(() => {
    const matrix = new THREE.Matrix4();
    const rotation = new THREE.Quaternion();
    const floorRotation = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
    footprints.forEach(([x, z, width, depth, yaw = 0], index) => {
      rotation.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw).multiply(floorRotation);
      matrix.compose(new THREE.Vector3(x, 0.045, z), rotation, new THREE.Vector3(width, depth, 1));
      mesh.current?.setMatrixAt(index, matrix);
    });
    if (mesh.current) {
      mesh.current.instanceMatrix.needsUpdate = true;
      mesh.current.computeBoundingSphere();
    }
  }, [footprints]);
  return <>
    {world.id === "alexandria" && <LoggiaLight />}
    <instancedMesh ref={mesh} args={[undefined, undefined, footprints.length]} raycast={() => null} renderOrder={1}>
      <planeGeometry />
      <meshBasicMaterial color="#0b0c12" map={mask} transparent opacity={0.44} depthWrite={false} polygonOffset polygonOffsetFactor={-1} />
    </instancedMesh>
    {(WINDOW_LIGHT[world.id] || []).map(([x, z, width, depth, yaw = 0], index) => (
      <group key={index} position={[x, 0.028, z]} rotation-y={yaw}>
        <mesh rotation-x={-Math.PI / 2} raycast={() => null}>
          <planeGeometry args={[width, depth]} />
          <meshBasicMaterial map={mask} color={world.id === "gothic" || world.id === "arkship" ? "#668bc2" : "#ffe2a2"} transparent opacity={world.id === "gothic" ? 0.13 : 0.1} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      </group>
    ))}
  </>;
}
