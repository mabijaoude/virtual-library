import { readFileSync } from "node:fs";
import { Object3D, Vector3 } from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { expect } from "vitest";

type GlbNode = {
  name?: string; mesh?: number; children?: number[]; extras?: { width?: number };
  translation?: number[]; rotation?: number[]; scale?: number[]; matrix?: number[];
  extensions?: { EXT_mesh_gpu_instancing?: { attributes: { TRANSLATION?: number; ROTATION?: number; SCALE?: number } } };
};
type Glb = {
  scene?: number; scenes: Array<{ nodes: number[] }>; nodes: GlbNode[];
  materials: Array<{ name?: string }>;
  meshes: Array<{ primitives: Array<{ attributes: { POSITION: number }; material: number; indices?: number; mode?: number }> }>;
  accessors: Array<{ bufferView: number; byteOffset?: number; componentType: number; count: number; type: string; normalized?: boolean }>;
  bufferViews: Array<{ byteOffset?: number; byteLength: number; byteStride?: number; extensions?: {
    EXT_meshopt_compression?: { byteOffset: number; byteLength: number; byteStride: number; count: number;
      mode: "ATTRIBUTES" | "TRIANGLES" | "INDICES"; filter?: "NONE" | "OCTAHEDRAL" | "QUATERNION" | "EXPONENTIAL" };
  } }>;
};

// Read the shipped triangles, not names or authored bounding boxes alone. The
// optimizer joins these walls and cabinet surrounds into large material meshes.
export async function readModel(id: string, tier: string) {
  await MeshoptDecoder.ready;
  const bytes = readFileSync(`public/worlds/assets/models/${id}-${tier}.glb`);
  let json: Glb | undefined;
  let binary: Uint8Array | undefined;
  for (let offset = 12; offset < bytes.length;) {
    const length = bytes.readUInt32LE(offset), type = bytes.readUInt32LE(offset + 4);
    const data = bytes.subarray(offset + 8, offset + 8 + length);
    if (type === 0x4e4f534a) json = JSON.parse(data.toString("utf8")) as Glb;
    if (type === 0x004e4942) binary = data;
    offset += 8 + length;
  }
  if (!json || !binary) throw new Error("Expected a GLB with JSON and embedded geometry");
  const model = json, payload = binary;
  const objects = model.nodes.map((node) => {
    const object = new Object3D();
    if (node.matrix) {
      object.matrix.fromArray(node.matrix);
      object.matrixAutoUpdate = false;
    } else {
      if (node.translation) object.position.fromArray(node.translation);
      if (node.rotation) object.quaternion.fromArray(node.rotation);
      if (node.scale) object.scale.fromArray(node.scale);
    }
    return object;
  });
  model.nodes.forEach((node, index) => node.children?.forEach((child) => objects[index].add(objects[child])));
  const scene = new Object3D();
  model.scenes[model.scene ?? 0].nodes.forEach((index) => scene.add(objects[index]));
  scene.updateMatrixWorld(true);
  const named = (name: string) => {
    const matches = model.nodes.flatMap((node, index) => node.name === name ? [{ node, object: objects[index] }] : []);
    expect(matches, name).toHaveLength(1);
    return matches[0];
  };
  const decodedViews = new Map<number, Uint8Array>();
  const accessorValues = (index: number) => {
    const accessor = model.accessors[index], view = model.bufferViews[accessor.bufferView];
    const compressed = view.extensions?.EXT_meshopt_compression;
    let data = decodedViews.get(accessor.bufferView);
    if (!data) {
      if (compressed) {
        data = new Uint8Array(compressed.count * compressed.byteStride);
        MeshoptDecoder.decodeGltfBuffer(data, compressed.count, compressed.byteStride,
          payload.subarray(compressed.byteOffset, compressed.byteOffset + compressed.byteLength), compressed.mode, compressed.filter);
      } else data = payload.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength);
      decodedViews.set(accessor.bufferView, data);
    }
    const componentCount = accessor.type === "VEC4" ? 4 : accessor.type === "VEC3" ? 3 : accessor.type === "SCALAR" ? 1 : 0;
    if (!componentCount) throw new Error(`Unexpected geometry accessor ${accessor.type}`);
    const componentBytes = accessor.componentType === 5126 || accessor.componentType === 5125 ? 4
      : accessor.componentType === 5122 || accessor.componentType === 5123 ? 2 : 1;
    const values = new DataView(data.buffer, data.byteOffset, data.byteLength);
    const read = (offset: number) => {
      const type = accessor.componentType;
      const value = type === 5126 ? values.getFloat32(offset, true) : type === 5125 ? values.getUint32(offset, true)
        : type === 5123 ? values.getUint16(offset, true) : type === 5122 ? values.getInt16(offset, true)
          : type === 5121 ? values.getUint8(offset) : values.getInt8(offset);
      const divisor = !accessor.normalized ? 1 : type === 5120 ? 127 : type === 5121 ? 255
        : type === 5122 ? 32767 : type === 5123 ? 65535 : 4294967295;
      return Math.max(accessor.normalized ? -1 : -Infinity, value / divisor);
    };
    const stride = view.byteStride ?? compressed?.byteStride ?? componentBytes * componentCount;
    return Array.from({ length: accessor.count * componentCount }, (_, valueIndex) => {
      const element = Math.floor(valueIndex / componentCount), component = valueIndex % componentCount;
      return read((accessor.byteOffset ?? 0) + element * stride + component * componentBytes);
    });
  };
  const matricesFor = (index: number) => {
    const attributes = model.nodes[index].extensions?.EXT_mesh_gpu_instancing?.attributes;
    const world = objects[index].matrixWorld;
    if (!attributes) return [world];
    const counts = Object.values(attributes).map(accessor => model.accessors[accessor].count);
    expect(new Set(counts).size, "instance counts").toBe(1);
    const read = (id?: number) => id === undefined ? undefined : accessorValues(id);
    const t = read(attributes.TRANSLATION), r = read(attributes.ROTATION), s = read(attributes.SCALE);
    return Array.from({ length: counts[0] }, (_, i) => {
      const instance = new Object3D();
      if (t) instance.position.fromArray(t, i * 3);
      if (r) instance.quaternion.fromArray(r, i * 4).normalize();
      if (s) instance.scale.fromArray(s, i * 3);
      instance.updateMatrix();
      return world.clone().multiply(instance.matrix);
    });
  };
  const surfaces = (matches: (name: string) => boolean) => model.nodes.flatMap((node, index) => {
    if (node.mesh === undefined || !matches(node.name || "")) return [];
    const points = model.meshes[node.mesh].primitives.flatMap(p => {
      const coords = accessorValues(p.attributes.POSITION);
      return Array.from({ length: coords.length / 3 }, (_, i) => new Vector3().fromArray(coords, i * 3));
    });
    return matricesFor(index).map(matrix => points.map(p => p.clone().applyMatrix4(matrix)));
  });
  return { model, named, matricesFor, accessorValues, surfaces };
}
