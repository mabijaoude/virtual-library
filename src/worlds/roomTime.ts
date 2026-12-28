import { createContext, useMemo } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";

export type RoomTime = { value: number };
export type Movement = (seconds: number) => void;
export type SurfaceMotion = (material: THREE.MeshStandardMaterial, time: RoomTime, object: THREE.Mesh) => void | Movement;
// Fiber copies the wrappers in a JSX uniforms map. Bind the live clock directly
// (e.g. uniforms-time={time}) so the shader sees frame updates without a render.
export const RoomClock = createContext<RoomTime>({ value: 0 });

// A stable shader uniform shared by moving surfaces and objects. Stop at the
// current pose and discard long gaps from hidden tabs, loading or frame stalls.
export function advanceRoomTime(clock: RoomTime, delta: number, paused: boolean) {
  if (!paused) clock.value += Math.min(0.1, Math.max(0, delta));
}

export function useRoomTime(paused: boolean) {
  const time = useMemo(() => ({ value: 0 }), []);
  useFrame((_, delta) => advanceRoomTime(time, delta, paused), -2);
  return time;
}

// Transform in the room frame, including any quantized or rotated parent
// nodes introduced by the optimizer. Always start at the authored rest pose.
export function rigidMovement(object: THREE.Object3D, origin: THREE.Vector3) {
  object.updateWorldMatrix(true, false);
  const parent = object.parent?.matrixWorld ?? new THREE.Matrix4();
  const right = new THREE.Matrix4().makeTranslation(-origin.x, -origin.y, -origin.z).multiply(object.matrixWorld);
  const left = parent.clone().invert();
  return (pose: THREE.Matrix4) => {
    object.matrix.multiplyMatrices(left, pose).multiply(right);
    object.matrix.decompose(object.position, object.quaternion, object.scale);
    object.matrixWorldNeedsUpdate = true;
  };
}

export function pivotMovement(object: THREE.Object3D, axis: THREE.Vector3, origin: THREE.Vector3) {
  const move = rigidMovement(object, origin);
  const pose = new THREE.Matrix4();
  return (angle: number) => move(pose.makeRotationAxis(axis, angle).setPosition(origin));
}
